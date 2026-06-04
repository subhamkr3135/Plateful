package com.plateful.service;

import com.plateful.model.entity.ImpactMetrics;
import com.plateful.repository.ImpactMetricsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class ImpactService {

    private final ImpactMetricsRepository impactMetricsRepository;

    @Value("${app.impact.co2-per-meal-kg}")
    private double co2PerMealKg;

    @Transactional(readOnly = true)
    public ImpactMetrics getMetrics() {
        return impactMetricsRepository.findAll()
                .stream()
                .findFirst()
                .orElse(ImpactMetrics.builder().build());
    }

    /**
     * Atomically increments all impact counters in a single SQL UPDATE.
     * This avoids the read-modify-write race condition that caused concurrent
     * order completions to overwrite each other's changes.
     */
    @Transactional
    public void recordCompletion(int quantity, BigDecimal revenue) {
        BigDecimal co2Saved = BigDecimal.valueOf(quantity * co2PerMealKg);
        int updated = impactMetricsRepository.incrementMetrics(quantity, co2Saved, revenue);

        // If no singleton row exists yet, create it and retry
        if (updated == 0) {
            ImpactMetrics seed = ImpactMetrics.builder()
                    .mealsSaved((long) quantity)
                    .co2SavedKg(co2Saved)
                    .revenueRecovered(revenue)
                    .totalOrders(1L)
                    .build();
            impactMetricsRepository.save(seed);
        }
    }
}
