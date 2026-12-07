package com.plateful.controller;

import com.plateful.dto.rating.CreateRatingRequest;
import com.plateful.dto.rating.RatingResponse;
import com.plateful.security.UserPrincipal;
import com.plateful.service.RatingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/ratings")
@RequiredArgsConstructor
public class RatingController {

    private final RatingService ratingService;

    /** Customer — submit a rating for a completed order */
    @PostMapping
    public ResponseEntity<RatingResponse> submitRating(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateRatingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ratingService.submitRating(principal.getId(), request));
    }

    /** Public — get all ratings for a vendor */
    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<List<RatingResponse>> getVendorRatings(
            @PathVariable UUID vendorId) {
        return ResponseEntity.ok(ratingService.getVendorRatings(vendorId));
    }
}
