package com.plateful.service;

import com.plateful.dto.order.OrderResponse;
import com.plateful.model.entity.FoodListing;
import com.plateful.model.entity.Order;
import com.plateful.model.entity.User;
import com.plateful.model.entity.Vendor;
import com.plateful.model.enums.OrderStatus;
import com.plateful.model.enums.PaymentStatus;
import com.plateful.repository.FoodListingRepository;
import com.plateful.repository.OrderRepository;
import com.plateful.repository.RatingRepository;
import com.plateful.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock private OrderRepository orderRepository;
    @Mock private FoodListingRepository foodListingRepository;
    @Mock private UserRepository userRepository;
    @Mock private RatingRepository ratingRepository;
    @Mock private ImpactService impactService;
    @Mock private NotificationService notificationService;
    @Mock private PaymentService paymentService;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(
                orderRepository,
                foodListingRepository,
                userRepository,
                ratingRepository,
                impactService,
                notificationService,
                paymentService
        );
    }

    @Test
    void confirmPaymentRejectsDifferentCustomerBeforeSignatureVerification() {
        Order order = pendingOrder();
        when(orderRepository.findByIdForUpdate(order.getId())).thenReturn(Optional.of(order));

        assertThrows(SecurityException.class, () -> orderService.confirmPayment(
                order.getId(),
                UUID.randomUUID(),
                "pay_123",
                order.getRazorpayOrderId(),
                "signature"
        ));

        verify(paymentService, never()).verifyPaymentSignature(
                order.getRazorpayOrderId(), "pay_123", "signature");
        verify(orderRepository, never()).save(order);
    }

    @Test
    void confirmPaymentRejectsGatewayOrderSubstitution() {
        Order order = pendingOrder();
        when(orderRepository.findByIdForUpdate(order.getId())).thenReturn(Optional.of(order));

        assertThrows(IllegalArgumentException.class, () -> orderService.confirmPayment(
                order.getId(),
                order.getUser().getId(),
                "pay_123",
                "order_attacker",
                "signature"
        ));

        verify(paymentService, never()).verifyPaymentSignature(
                "order_attacker", "pay_123", "signature");
    }

    @Test
    void vendorResponsesNeverExposePickupOrCheckoutSecrets() {
        Order order = pendingOrder();
        when(orderRepository.findByVendorIdWithDetails(order.getVendor().getId()))
                .thenReturn(List.of(order));

        OrderResponse response = orderService.getVendorOrders(order.getVendor().getId()).getFirst();

        assertNull(response.getPickupCode());
        assertNull(response.getRazorpayOrderId());
        assertNull(response.getRazorpayKeyId());
    }

    @Test
    void pendingCustomerOrdersHidePickupCodeUntilPaid() {
        Order order = pendingOrder();
        when(ratingRepository.findRatedOrderIdsByUserId(order.getUser().getId())).thenReturn(Set.of());
        when(orderRepository.findByUserIdWithDetails(order.getUser().getId())).thenReturn(List.of(order));

        OrderResponse response = orderService.getCustomerOrders(order.getUser().getId()).getFirst();

        assertNull(response.getPickupCode());
        assertEquals("order_123", response.getRazorpayOrderId());
    }

    @Test
    void cancellationCannotBeReplayedAfterStateTransition() {
        Order order = pendingOrder();
        order.setOrderStatus(OrderStatus.CANCELLED);
        when(orderRepository.findByIdForUpdate(order.getId())).thenReturn(Optional.of(order));

        assertThrows(IllegalArgumentException.class,
                () -> orderService.cancelOrder(order.getId(), order.getUser().getId()));

        verify(foodListingRepository, never()).findByIdForUpdate(order.getListing().getId());
    }

    @Test
    void expireStalePendingOrdersReleasesStock() {
        Order order = pendingOrder();
        order.getListing().setQuantityAvailable(5);
        order.getListing().setQuantitySold(2);
        when(orderRepository.findExpiredPendingOrders(any())).thenReturn(List.of(order));
        when(orderRepository.findByIdForUpdate(order.getId())).thenReturn(Optional.of(order));
        when(foodListingRepository.findByIdForUpdate(order.getListing().getId()))
                .thenReturn(Optional.of(order.getListing()));

        orderService.expireStalePendingOrders(Instant.now());

        assertEquals(OrderStatus.CANCELLED, order.getOrderStatus());
        assertEquals(1, order.getListing().getQuantitySold());
        verify(foodListingRepository).save(order.getListing());
    }

    private Order pendingOrder() {
        User customer = User.builder()
                .id(UUID.randomUUID())
                .name("Customer")
                .email("customer@example.com")
                .build();
        User vendorUser = User.builder()
                .id(UUID.randomUUID())
                .name("Vendor")
                .email("vendor@example.com")
                .build();
        Vendor vendor = Vendor.builder()
                .id(UUID.randomUUID())
                .user(vendorUser)
                .restaurantName("Test Kitchen")
                .verified(true)
                .build();
        FoodListing listing = FoodListing.builder()
                .id(UUID.randomUUID())
                .vendor(vendor)
                .foodName("Meal")
                .pickupStartTime(Instant.now())
                .pickupEndTime(Instant.now().plusSeconds(3600))
                .build();

        return Order.builder()
                .id(UUID.randomUUID())
                .user(customer)
                .vendor(vendor)
                .listing(listing)
                .quantity(1)
                .unitPrice(BigDecimal.TEN)
                .totalAmount(BigDecimal.TEN)
                .paymentStatus(PaymentStatus.PENDING)
                .orderStatus(OrderStatus.PENDING)
                .razorpayOrderId("order_123")
                .pickupCode("123456")
                .build();
    }
}
