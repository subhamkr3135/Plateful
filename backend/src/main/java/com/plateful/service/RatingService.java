package com.plateful.service;

import com.plateful.dto.rating.CreateRatingRequest;
import com.plateful.dto.rating.RatingResponse;
import com.plateful.model.entity.Order;
import com.plateful.model.entity.Rating;
import com.plateful.model.entity.User;
import com.plateful.model.entity.Vendor;
import com.plateful.model.enums.OrderStatus;
import com.plateful.repository.OrderRepository;
import com.plateful.repository.RatingRepository;
import com.plateful.repository.UserRepository;
import com.plateful.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RatingService {

    private final RatingRepository ratingRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final NotificationService notificationService;

    @Transactional
    public RatingResponse submitRating(UUID userId, CreateRatingRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Order order = orderRepository.findByIdWithDetails(request.getOrderId())
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        // Validate the order belongs to this user
        if (!order.getUser().getId().equals(userId)) {
            throw new SecurityException("Not authorized to rate this order");
        }

        // Validate order is completed
        if (order.getOrderStatus() != OrderStatus.COMPLETED) {
            throw new IllegalArgumentException("Can only rate completed orders");
        }

        // Check for duplicate rating
        if (ratingRepository.existsByOrderId(request.getOrderId())) {
            throw new IllegalArgumentException("You have already rated this order");
        }

        Vendor vendor = order.getVendor();

        Rating rating = Rating.builder()
                .user(user)
                .vendor(vendor)
                .order(order)
                .score(request.getScore())
                .comment(request.getComment())
                .build();

        rating = ratingRepository.save(rating);

        // Recalculate vendor's average rating
        updateVendorRating(vendor);

        // Notify the vendor
        notificationService.createNotification(
                vendor.getUser().getId(),
                "New Review Received",
                "You received a " + request.getScore() + "★ review" +
                        (request.getComment() != null && !request.getComment().isBlank()
                                ? ": \"" + request.getComment() + "\""
                                : "")
        );

        return toResponse(rating);
    }

    @Transactional(readOnly = true)
    public List<RatingResponse> getVendorRatings(UUID vendorId) {
        return ratingRepository.findByVendorIdWithUser(vendorId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private void updateVendorRating(Vendor vendor) {
        List<Rating> allRatings = ratingRepository.findByVendorId(vendor.getId());
        if (allRatings.isEmpty()) return;

        double avg = allRatings.stream()
                .mapToInt(Rating::getScore)
                .average()
                .orElse(0.0);

        vendor.setRating(BigDecimal.valueOf(avg).setScale(1, RoundingMode.HALF_UP));
        vendor.setTotalRatings(allRatings.size());
        vendorRepository.save(vendor);
    }

    private RatingResponse toResponse(Rating r) {
        return RatingResponse.builder()
                .id(r.getId())
                .userName(r.getUser().getName())
                .score(r.getScore())
                .comment(r.getComment())
                .createdAt(r.getCreatedAt())
                .build();
    }
}
