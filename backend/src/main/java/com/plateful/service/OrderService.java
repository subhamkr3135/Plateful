package com.plateful.service;

import com.plateful.dto.order.CreateOrderRequest;
import com.plateful.dto.order.OrderResponse;
import com.plateful.model.entity.FoodListing;
import com.plateful.model.entity.Order;
import com.plateful.model.entity.User;
import com.plateful.model.enums.OrderStatus;
import com.plateful.model.enums.PaymentStatus;
import com.plateful.repository.FoodListingRepository;
import com.plateful.repository.OrderRepository;
import com.plateful.repository.RatingRepository;
import com.plateful.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final OrderRepository orderRepository;
    private final FoodListingRepository foodListingRepository;
    private final UserRepository userRepository;
    private final RatingRepository ratingRepository;
    private final ImpactService impactService;
    private final NotificationService notificationService;
    private final PaymentService paymentService;

    @Transactional
    public OrderResponse createOrder(UUID userId, CreateOrderRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // Acquire a pessimistic write lock on the listing row to prevent stock oversell
        // when multiple customers purchase the last units simultaneously.
        FoodListing listing = foodListingRepository.findByIdForUpdate(request.getListingId())
                .orElseThrow(() -> new IllegalArgumentException("Listing not found"));

        if (!listing.getIsActive()) {
            throw new IllegalArgumentException("Listing is no longer active");
        }
        if (!listing.getVendor().getVerified()) {
            throw new IllegalArgumentException("Vendor is not verified");
        }
        if (!listing.getPickupEndTime().isAfter(Instant.now())) {
            throw new IllegalArgumentException("Pickup window has ended");
        }

        int available = listing.getQuantityAvailable() - listing.getQuantitySold();
        if (request.getQuantity() > available) {
            throw new IllegalArgumentException("Only " + available + " items available");
        }

        BigDecimal totalAmount = listing.getSellingPrice().multiply(BigDecimal.valueOf(request.getQuantity()));

        String pickupCode = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));

        // Create a Razorpay order for payment
        String razorpayOrderId = paymentService.createRazorpayOrder(totalAmount);

        Order order = Order.builder()
                .user(user)
                .listing(listing)
                .vendor(listing.getVendor())
                .quantity(request.getQuantity())
                .unitPrice(listing.getSellingPrice())
                .totalAmount(totalAmount)
                .pickupCode(pickupCode)
                .orderStatus(OrderStatus.PENDING)
                .paymentStatus(PaymentStatus.PENDING)
                .razorpayOrderId(razorpayOrderId)
                .build();

        order = orderRepository.save(order);

        // Update quantity sold
        listing.setQuantitySold(listing.getQuantitySold() + request.getQuantity());
        foodListingRepository.save(listing);

        return toCustomerResponse(order, false);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getCustomerOrders(UUID userId) {
        Set<UUID> ratedOrderIds = ratingRepository.findRatedOrderIdsByUserId(userId);
        return orderRepository.findByUserIdWithDetails(userId)
                .stream()
                .map(o -> toCustomerResponse(o, ratedOrderIds.contains(o.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getVendorOrders(UUID vendorId) {
        return orderRepository.findByVendorIdWithDetails(vendorId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAllWithDetails()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<com.plateful.dto.VendorAnalyticsDTO> getVendorAnalytics(UUID vendorId) {
        return orderRepository.getVendorAnalytics(vendorId);
    }

    @Transactional(readOnly = true)
    public List<com.plateful.dto.VendorAnalyticsDTO> getAllAnalytics() {
        return orderRepository.getAllAnalytics();
    }

    @Transactional
    public OrderResponse confirmPayment(
            UUID orderId,
            UUID userId,
            String paymentId,
            String razorpayOrderId,
            String signature) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        if (!order.getUser().getId().equals(userId)) {
            throw new SecurityException("Not authorized to confirm payment for this order");
        }
        if (order.getOrderStatus() != OrderStatus.PENDING
                || order.getPaymentStatus() != PaymentStatus.PENDING) {
            throw new IllegalArgumentException("Order is not awaiting payment");
        }
        if (order.getRazorpayOrderId() == null
                || !order.getRazorpayOrderId().equals(razorpayOrderId)) {
            throw new IllegalArgumentException("Payment order does not match");
        }

        paymentService.verifyPaymentSignature(razorpayOrderId, paymentId, signature);

        order.setPaymentStatus(PaymentStatus.PAID);
        order.setOrderStatus(OrderStatus.CONFIRMED);
        order.setPaymentId(paymentId);
        order.setRazorpaySignature(signature);

        order = orderRepository.save(order);

        // Notify vendor only once payment is confirmed
        notificationService.createNotification(
                order.getVendor().getUser().getId(),
                "New Paid Order Received",
                "You have a confirmed order for " + order.getListing().getFoodName()
                        + " (Qty: " + order.getQuantity() + ")"
        );

        return toCustomerResponse(order, false);
    }

    /** Idempotently confirm an order from a verified Razorpay payment.captured webhook. */
    @Transactional
    public void confirmPaymentFromWebhook(String razorpayOrderId, String paymentId) {
        orderRepository.findByRazorpayOrderIdForUpdate(razorpayOrderId).ifPresent(order -> {
            if (order.getPaymentStatus() == PaymentStatus.PAID) {
                return; // already confirmed
            }
            if (order.getOrderStatus() != OrderStatus.PENDING) {
                log.warn("Webhook received payment.captured for non-pending order {} (status={})",
                        order.getId(), order.getOrderStatus());
                return;
            }
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setOrderStatus(OrderStatus.CONFIRMED);
            order.setPaymentId(paymentId);
            orderRepository.save(order);

            notificationService.createNotification(
                    order.getVendor().getUser().getId(),
                    "New Paid Order Received",
                    "You have a confirmed order for " + order.getListing().getFoodName()
                            + " (Qty: " + order.getQuantity() + ")"
            );
            log.info("Confirmed order {} via Razorpay webhook (paymentId={})", order.getId(), paymentId);
        });
    }

    @Transactional
    public OrderResponse verifyPickupAndComplete(UUID orderId, String pickupCode, UUID vendorId) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        // IDOR protection: ensure the verifying vendor owns this order
        if (!order.getVendor().getId().equals(vendorId)) {
            throw new SecurityException("Not authorized to verify this order");
        }

        if (order.getOrderStatus() != OrderStatus.CONFIRMED) {
            throw new IllegalArgumentException("Order is not in CONFIRMED status");
        }

        if (order.getPickupCode() == null || !order.getPickupCode().equals(pickupCode)) {
            throw new IllegalArgumentException("Invalid pickup code");
        }

        order.setOrderStatus(OrderStatus.COMPLETED);
        order = orderRepository.save(order);

        // Update impact metrics
        impactService.recordCompletion(order.getQuantity(), order.getTotalAmount());

        // Notify customer that their order is complete
        notificationService.createNotification(
                order.getUser().getId(),
                "Pickup Verified",
                "Your order for " + order.getListing().getFoodName() + " has been verified and completed!"
        );

        return toResponse(order);
    }

    @Transactional
    public OrderResponse cancelOrder(UUID orderId, UUID userId) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        // IDOR protection: ensure only the customer who placed the order can cancel it
        if (!order.getUser().getId().equals(userId)) {
            throw new SecurityException("Not authorized to cancel this order");
        }

        if (order.getOrderStatus() != OrderStatus.PENDING
                || order.getPaymentStatus() != PaymentStatus.PENDING) {
            throw new IllegalArgumentException("Only unpaid pending orders can be cancelled");
        }

        order.setOrderStatus(OrderStatus.CANCELLED);

        // Lock the listing before restoring stock to avoid lost updates.
        FoodListing listing = foodListingRepository.findByIdForUpdate(order.getListing().getId())
                .orElseThrow(() -> new IllegalArgumentException("Listing not found"));
        listing.setQuantitySold(Math.max(0, listing.getQuantitySold() - order.getQuantity()));
        foodListingRepository.save(listing);

        order = orderRepository.save(order);
        return toCustomerResponse(order, false);
    }

    /** Auto-cancel abandoned unpaid PENDING orders and restore reserved stock. */
    @Transactional
    public void expireStalePendingOrders(Instant cutoff) {
        List<Order> staleOrders = orderRepository.findExpiredPendingOrders(cutoff);
        for (Order stale : staleOrders) {
            Order lockedOrder = orderRepository.findByIdForUpdate(stale.getId()).orElse(null);
            if (lockedOrder == null
                    || lockedOrder.getOrderStatus() != OrderStatus.PENDING
                    || lockedOrder.getPaymentStatus() != PaymentStatus.PENDING) {
                continue;
            }
            lockedOrder.setOrderStatus(OrderStatus.CANCELLED);
            orderRepository.save(lockedOrder);

            foodListingRepository.findByIdForUpdate(lockedOrder.getListing().getId()).ifPresent(listing -> {
                listing.setQuantitySold(Math.max(0, listing.getQuantitySold() - lockedOrder.getQuantity()));
                foodListingRepository.save(listing);
            });
            log.info("Expired stale unpaid order {} and restored {} unit(s) of stock.",
                    lockedOrder.getId(), lockedOrder.getQuantity());
        }
    }

    private OrderResponse toResponse(Order o) {
        FoodListing listing = o.getListing();
        return OrderResponse.builder()
                .id(o.getId())
                .userId(o.getUser().getId())
                .listingId(listing.getId())
                .vendorId(o.getVendor().getId())
                .foodName(listing.getFoodName())
                .restaurantName(o.getVendor().getRestaurantName())
                .vendorAddress(o.getVendor().getAddress())
                .quantity(o.getQuantity())
                .unitPrice(o.getUnitPrice())
                .totalAmount(o.getTotalAmount())
                .paymentStatus(o.getPaymentStatus().name())
                .orderStatus(o.getOrderStatus().name())
                .pickupStartTime(listing.getPickupStartTime())
                .pickupEndTime(listing.getPickupEndTime())
                .createdAt(o.getCreatedAt())
                .build();
    }

    private OrderResponse toCustomerResponse(Order order, boolean hasRated) {
        OrderResponse response = toResponse(order);
        response.setHasRated(hasRated);
        if (order.getOrderStatus() == OrderStatus.PENDING && order.getPaymentStatus() == PaymentStatus.PENDING) {
            response.setRazorpayOrderId(order.getRazorpayOrderId());
            response.setRazorpayKeyId(paymentService.getRazorpayKeyId());
        }
        // Only reveal pickup code once payment is confirmed
        if (order.getPaymentStatus() == PaymentStatus.PAID
                && (order.getOrderStatus() == OrderStatus.CONFIRMED || order.getOrderStatus() == OrderStatus.COMPLETED)) {
            response.setPickupCode(order.getPickupCode());
        }
        return response;
    }
}
