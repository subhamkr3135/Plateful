package com.plateful.service;

import com.plateful.dto.food.CreateListingRequest;
import com.plateful.dto.food.FoodListingResponse;
import com.plateful.model.entity.FoodListing;
import com.plateful.model.entity.Vendor;
import com.plateful.repository.FoodListingRepository;
import com.plateful.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FoodListingService {

    private final FoodListingRepository foodListingRepository;
    private final VendorRepository vendorRepository;

    @Transactional(readOnly = true)
    public List<FoodListingResponse> getAvailableListings(Double lat, Double lng, Double radiusKm, String category) {
        List<FoodListing> listings;
        if (category != null && !category.isBlank()) {
            listings = foodListingRepository.findAvailableByCategory(Instant.now(), category);
        } else {
            listings = foodListingRepository.findAvailableListings(Instant.now());
        }

        return listings.stream()
                .map(f -> {
                    Double distanceKm = null;
                    if (lat != null && lng != null) {
                        distanceKm = haversine(lat, lng, f.getVendor().getLatitude(), f.getVendor().getLongitude());
                    }
                    return toResponse(f, distanceKm);
                })
                .filter(r -> {
                    if (radiusKm != null && r.getDistanceKm() != null) {
                        return r.getDistanceKm() <= radiusKm;
                    }
                    return true;
                })
                .sorted(Comparator.comparing(
                        FoodListingResponse::getDistanceKm,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }

    @Transactional(readOnly = true)
    public FoodListingResponse getListingById(UUID id) {
        FoodListing listing = foodListingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Listing not found"));
        if (!listing.getIsActive()
                || !listing.getVendor().getVerified()
                || listing.getPickupEndTime().isBefore(Instant.now())
                || listing.getQuantitySold() >= listing.getQuantityAvailable()) {
            throw new IllegalArgumentException("Listing is not available");
        }
        return toResponse(listing, null);
    }

    @Transactional
    public FoodListingResponse createListing(UUID userId, CreateListingRequest request) {
        Vendor vendor = vendorRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));
        if (!vendor.getVerified()) {
            throw new SecurityException("Vendor must be verified before creating listings");
        }

        // Validate pickup window — end time must be in the future and strictly after start time
        if (request.getPickupStartTime() != null && request.getPickupEndTime() != null) {
            if (!request.getPickupEndTime().isAfter(request.getPickupStartTime())) {
                throw new IllegalArgumentException("Pickup end time must be after pickup start time");
            }
            if (!request.getPickupEndTime().isAfter(Instant.now())) {
                throw new IllegalArgumentException("Pickup end time must be in the future");
            }
        }

        String type = request.getListingType() != null ? request.getListingType() : "REGULAR";
        if (!List.of("REGULAR", "SURPRISE_BOX", "NEAR_EXPIRY").contains(type)) {
            throw new IllegalArgumentException("Invalid listing type");
        }

        BigDecimal sellingPrice = request.getOriginalPrice()
                .multiply(BigDecimal.valueOf(100 - request.getDiscountPercent()))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        if (sellingPrice.compareTo(BigDecimal.ONE) < 0) {
            throw new IllegalArgumentException("Selling price must be at least ₹1.00");
        }

        if (request.getDynamicPricingEnabled() != null && request.getDynamicPricingEnabled()) {
            if (request.getMinimumPrice() == null
                    || request.getMinimumPrice().compareTo(BigDecimal.ONE) < 0
                    || request.getMinimumPrice().compareTo(sellingPrice) >= 0) {
                throw new IllegalArgumentException("Floor price must be at least ₹1.00 and lower than the selling price");
            }
            if (request.getPriceDropThresholdHours() != null && request.getPriceDropThresholdHours() < 1) {
                throw new IllegalArgumentException("Price drop threshold must be at least 1 hour");
            }
        }

        FoodListing listing = FoodListing.builder()
                .vendor(vendor)
                .foodName(request.getFoodName())
                .description(request.getDescription())
                .imageUrl(request.getImageUrl())
                .originalPrice(request.getOriginalPrice())
                .discountPercent(request.getDiscountPercent())
                .sellingPrice(sellingPrice)
                .quantityAvailable(request.getQuantityAvailable())
                .category(request.getCategory())
                .pickupStartTime(request.getPickupStartTime())
                .pickupEndTime(request.getPickupEndTime())
                .listingType(type)
                .boxValue(request.getBoxValue())
                .expiryDate(request.getExpiryDate())
                .brand(request.getBrand())
                .dynamicPricingEnabled(request.getDynamicPricingEnabled() != null && request.getDynamicPricingEnabled())
                .minimumPrice(request.getMinimumPrice())
                .priceDropThresholdHours(request.getPriceDropThresholdHours() != null ? request.getPriceDropThresholdHours() : 2)
                .build();

        listing = foodListingRepository.save(listing);
        return toResponse(listing, null);
    }

    @Transactional(readOnly = true)
    public List<FoodListingResponse> getListingsByType(String listingType) {
        List<FoodListing> listings = foodListingRepository.findAvailableByListingType(Instant.now(), listingType);
        return listings.stream()
                .map(f -> toResponse(f, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FoodListingResponse> getVendorListings(UUID userId) {
        Vendor vendor = vendorRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));
        return foodListingRepository.findByVendor(vendor)
                .stream()
                .map(f -> toResponse(f, null))
                .toList();
    }

    @Transactional
    public void deactivateListing(UUID userId, UUID listingId) {
        Vendor vendor = vendorRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));

        FoodListing listing = foodListingRepository.findById(listingId)
                .orElseThrow(() -> new IllegalArgumentException("Listing not found"));

        if (!listing.getVendor().getId().equals(vendor.getId())) {
            throw new SecurityException("Not authorized to modify this listing");
        }

        listing.setIsActive(false);
        foodListingRepository.save(listing);
    }

    @Transactional
    public FoodListingResponse reactivateListing(UUID userId, UUID listingId) {
        Vendor vendor = vendorRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));

        FoodListing listing = foodListingRepository.findById(listingId)
                .orElseThrow(() -> new IllegalArgumentException("Listing not found"));

        if (!listing.getVendor().getId().equals(vendor.getId())) {
            throw new SecurityException("Not authorized to modify this listing");
        }
        if (!listing.getPickupEndTime().isAfter(Instant.now())) {
            throw new IllegalArgumentException("Cannot reactivate an expired listing — please create a new listing");
        }

        listing.setIsActive(true);
        listing = foodListingRepository.save(listing);
        return toResponse(listing, null);
    }

    private FoodListingResponse toResponse(FoodListing f, Double distanceKm) {
        Vendor v = f.getVendor();
        return FoodListingResponse.builder()
                .id(f.getId())
                .vendorId(v.getId())
                .restaurantName(v.getRestaurantName())
                .vendorAddress(v.getAddress())
                .vendorLogoUrl(v.getLogoUrl())
                .foodName(f.getFoodName())
                .description(f.getDescription())
                .imageUrl(f.getImageUrl())
                .originalPrice(f.getOriginalPrice())
                .discountPercent(f.getDiscountPercent())
                .sellingPrice(f.getSellingPrice())
                .quantityAvailable(f.getQuantityAvailable() - f.getQuantitySold())
                .quantitySold(f.getQuantitySold())
                .isActive(f.getIsActive())
                .category(f.getCategory())
                .pickupStartTime(f.getPickupStartTime())
                .pickupEndTime(f.getPickupEndTime())
                .distanceKm(distanceKm != null ? Math.round(distanceKm * 100.0) / 100.0 : null)
                .vendorLatitude(v.getLatitude())
                .vendorLongitude(v.getLongitude())
                .vendorRating(v.getRating())
                .createdAt(f.getCreatedAt())
                .listingType(f.getListingType())
                .boxValue(f.getBoxValue())
                .expiryDate(f.getExpiryDate())
                .brand(f.getBrand())
                .vendorType(v.getVendorType())
                .dynamicPricingEnabled(f.getDynamicPricingEnabled())
                .build();
    }

    /** Haversine formula — distance between two GPS points in km */
    private double haversine(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                 + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                 * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
