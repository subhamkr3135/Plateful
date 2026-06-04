package com.plateful.repository;

import com.plateful.model.entity.ImpactMetrics;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.UUID;

public interface ImpactMetricsRepository extends JpaRepository<ImpactMetrics, UUID> {

    /**
     * Atomically increments the impact metrics in a single UPDATE statement,
     * avoiding dirty-read/dirty-write race conditions from concurrent order completions.
     */
    @Modifying
    @Query("""
        UPDATE ImpactMetrics m SET
            m.mealsSaved       = m.mealsSaved       + :meals,
            m.co2SavedKg       = m.co2SavedKg       + :co2,
            m.revenueRecovered = m.revenueRecovered + :revenue,
            m.totalOrders      = m.totalOrders      + 1
        """)
    int incrementMetrics(
            @Param("meals")   int         meals,
            @Param("co2")     BigDecimal  co2,
            @Param("revenue") BigDecimal  revenue
    );
}
