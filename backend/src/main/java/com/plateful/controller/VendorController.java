package com.plateful.controller;

import com.plateful.dto.admin.AdminVendorResponse;
import com.plateful.dto.food.CreateListingRequest;
import com.plateful.dto.food.FoodListingResponse;
import com.plateful.dto.order.OrderResponse;
import com.plateful.dto.order.VerifyPickupRequest;
import com.plateful.model.entity.Vendor;
import com.plateful.repository.VendorRepository;
import com.plateful.security.UserPrincipal;
import com.plateful.service.FoodListingService;
import com.plateful.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/vendor")
@RequiredArgsConstructor
public class VendorController {

    private final FoodListingService foodListingService;
    private final OrderService orderService;
    private final VendorRepository vendorRepository;

    /** Vendor — get own store profile & verification status */
    @GetMapping("/me")
    public ResponseEntity<AdminVendorResponse> getMyVendorProfile(
            @AuthenticationPrincipal UserPrincipal principal) {
        Vendor v = vendorRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));
        return ResponseEntity.ok(AdminVendorResponse.builder()
                .id(v.getId())
                .userId(principal.getId())
                .ownerName(principal.getName())
                .ownerEmail(principal.getEmail())
                .restaurantName(v.getRestaurantName())
                .description(v.getDescription())
                .address(v.getAddress())
                .latitude(v.getLatitude())
                .longitude(v.getLongitude())
                .phone(v.getPhone())
                .vendorType(v.getVendorType())
                .logoUrl(v.getLogoUrl())
                .verified(v.getVerified())
                .rating(v.getRating())
                .totalRatings(v.getTotalRatings())
                .createdAt(v.getCreatedAt())
                .build());
    }

    /** Vendor — create a new food listing */
    @PostMapping("/listings")
    public ResponseEntity<FoodListingResponse> createListing(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateListingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(foodListingService.createListing(principal.getId(), request));
    }

    /** Vendor — view their listings */
    @GetMapping("/listings")
    public ResponseEntity<List<FoodListingResponse>> getMyListings(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(foodListingService.getVendorListings(principal.getId()));
    }

    /** Vendor — deactivate a listing */
    @PatchMapping("/listings/{id}/deactivate")
    public ResponseEntity<Void> deactivateListing(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        foodListingService.deactivateListing(principal.getId(), id);
        return ResponseEntity.noContent().build();
    }

    /** Vendor — reactivate an active-window listing */
    @PatchMapping("/listings/{id}/reactivate")
    public ResponseEntity<FoodListingResponse> reactivateListing(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        return ResponseEntity.ok(foodListingService.reactivateListing(principal.getId(), id));
    }

    /** Vendor — delete (deactivate) a listing */
    @DeleteMapping("/listings/{id}")
    public ResponseEntity<Void> deleteListing(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        foodListingService.deactivateListing(principal.getId(), id);
        return ResponseEntity.noContent().build();
    }

    /** Vendor — view incoming orders */
    @GetMapping("/orders")
    public ResponseEntity<List<OrderResponse>> getVendorOrders(
            @AuthenticationPrincipal UserPrincipal principal) {
        Vendor vendor = vendorRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));
        return ResponseEntity.ok(orderService.getVendorOrders(vendor.getId()));
    }

    /** Vendor — verify pickup code and complete order */
    @PatchMapping("/orders/{id}/verify-pickup")
    public ResponseEntity<OrderResponse> verifyPickup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody VerifyPickupRequest request) {
        Vendor vendor = vendorRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));
        return ResponseEntity.ok(orderService.verifyPickupAndComplete(id, request.getPickupCode(), vendor.getId()));
    }

    /** Vendor — analytics */
    @GetMapping("/analytics")
    public ResponseEntity<List<com.plateful.dto.VendorAnalyticsDTO>> getVendorAnalytics(
            @AuthenticationPrincipal UserPrincipal principal) {
        Vendor vendor = vendorRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));
        return ResponseEntity.ok(orderService.getVendorAnalytics(vendor.getId()));
    }
}
