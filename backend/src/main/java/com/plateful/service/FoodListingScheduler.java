package com.plateful.service;

import com.plateful.model.entity.FoodListing;
import com.plateful.repository.FoodListingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class FoodListingScheduler {

    private final FoodListingRepository foodListingRepository;
    private final OrderService orderService;

    @Scheduled(fixedRate = 60000) // Run every minute
    @Transactional
    public void processFoodListings() {
        Instant now = Instant.now();

        // 1. Release stock held by abandoned unpaid PENDING orders (>15 minutes old)
        orderService.expireStalePendingOrders(now.minus(15, ChronoUnit.MINUTES));

        // 2. Process Expiries
        List<FoodListing> expiredListings = foodListingRepository.findByIsActiveTrueAndPickupEndTimeBefore(now);
        if (!expiredListings.isEmpty()) {
            expiredListings.forEach(listing -> {
                listing.setIsActive(false);
                log.info("Listing {} has expired and is now inactive.", listing.getId());
            });
            foodListingRepository.saveAll(expiredListings);
        }

        // 3. Process Dynamic Pricing
        List<FoodListing> eligibleListings = foodListingRepository.findEligibleForDynamicPricing();
        List<FoodListing> listingsToUpdate = eligibleListings.stream()
                .filter(listing -> {
                    int thresholdHours = listing.getPriceDropThresholdHours() != null
                            ? listing.getPriceDropThresholdHours()
                            : 2;
                    Instant thresholdTime = listing.getPickupEndTime()
                            .minus(thresholdHours, ChronoUnit.HOURS);
                    return now.isAfter(thresholdTime);
                })
                .peek(listing -> {
                    log.info("Applying dynamic pricing to listing {}: dropping price from {} to {}",
                            listing.getId(), listing.getSellingPrice(), listing.getMinimumPrice());
                    listing.setSellingPrice(listing.getMinimumPrice());
                    if (listing.getOriginalPrice() != null && listing.getOriginalPrice().compareTo(BigDecimal.ZERO) > 0) {
                        int newDiscount = listing.getOriginalPrice()
                                .subtract(listing.getMinimumPrice())
                                .multiply(BigDecimal.valueOf(100))
                                .divide(listing.getOriginalPrice(), 0, RoundingMode.HALF_UP)
                                .intValue();
                        listing.setDiscountPercent(Math.max(0, Math.min(99, newDiscount)));
                    }
                })
                .toList();

        if (!listingsToUpdate.isEmpty()) {
            foodListingRepository.saveAll(listingsToUpdate);
        }
    }
}
