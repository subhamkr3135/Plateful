package com.plateful.controller;

import com.plateful.dto.admin.AdminVendorResponse;
import com.plateful.dto.order.OrderResponse;
import com.plateful.model.entity.Vendor;
import com.plateful.repository.VendorRepository;
import com.plateful.service.NotificationService;
import com.plateful.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final VendorRepository vendorRepository;
    private final OrderService orderService;
    private final NotificationService notificationService;

    /** Admin — list all vendors (verified and unverified) */
    @GetMapping("/vendors")
    @Transactional(readOnly = true)
    public ResponseEntity<List<AdminVendorResponse>> getAllVendors() {
        return ResponseEntity.ok(vendorRepository.findAllWithUser().stream()
                .map(this::toResponse)
                .toList());
    }

    /** Admin — list unverified vendors */
    @GetMapping("/vendors/unverified")
    @Transactional(readOnly = true)
    public ResponseEntity<List<AdminVendorResponse>> getUnverifiedVendors() {
        return ResponseEntity.ok(vendorRepository.findUnverifiedWithUser().stream()
                .map(this::toResponse)
                .toList());
    }

    /** Admin — verify a vendor */
    @PutMapping("/vendors/{id}/verify")
    @Transactional
    public ResponseEntity<AdminVendorResponse> verifyVendor(@PathVariable UUID id) {
        Vendor vendor = vendorRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Vendor not found"));
        vendor.setVerified(true);
        vendor = vendorRepository.save(vendor);

        notificationService.createNotification(
                vendor.getUser().getId(),
                "Store Verified!",
                "Your store " + vendor.getRestaurantName() + " has been verified. You can now publish surplus food listings!"
        );
        return ResponseEntity.ok(toResponse(vendor));
    }

    /** Admin — suspend / unverify a vendor */
    @PutMapping("/vendors/{id}/unverify")
    @Transactional
    public ResponseEntity<AdminVendorResponse> unverifyVendor(@PathVariable UUID id) {
        Vendor vendor = vendorRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Vendor not found"));
        vendor.setVerified(false);
        vendor = vendorRepository.save(vendor);

        notificationService.createNotification(
                vendor.getUser().getId(),
                "Store Verification Paused",
                "Verification for " + vendor.getRestaurantName() + " has been paused by an administrator. Contact support for details."
        );
        return ResponseEntity.ok(toResponse(vendor));
    }

    /** Admin — all orders across the platform */
    @GetMapping("/orders")
    public ResponseEntity<List<OrderResponse>> getAllOrders() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    /** Admin — global analytics */
    @GetMapping("/analytics")
    public ResponseEntity<List<com.plateful.dto.VendorAnalyticsDTO>> getAllAnalytics() {
        return ResponseEntity.ok(orderService.getAllAnalytics());
    }

    private AdminVendorResponse toResponse(Vendor vendor) {
        return AdminVendorResponse.builder()
                .id(vendor.getId())
                .userId(vendor.getUser().getId())
                .ownerName(vendor.getUser().getName())
                .ownerEmail(vendor.getUser().getEmail())
                .restaurantName(vendor.getRestaurantName())
                .description(vendor.getDescription())
                .address(vendor.getAddress())
                .latitude(vendor.getLatitude())
                .longitude(vendor.getLongitude())
                .phone(vendor.getPhone())
                .vendorType(vendor.getVendorType())
                .logoUrl(vendor.getLogoUrl())
                .verified(vendor.getVerified())
                .rating(vendor.getRating())
                .totalRatings(vendor.getTotalRatings())
                .createdAt(vendor.getCreatedAt())
                .build();
    }
}
