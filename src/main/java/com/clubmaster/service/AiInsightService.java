package com.clubmaster.service;

import com.clubmaster.dto.AiInsight;
import com.clubmaster.entity.Order;
import com.clubmaster.entity.OrderItem;
import com.clubmaster.entity.Product;
import com.clubmaster.repository.OrderItemRepository;
import com.clubmaster.repository.OrderRepository;
import com.clubmaster.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AiInsightService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private ProductRepository productRepository;

    public AiInsight generateInsights() {
        LocalDateTime weekStart = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).atStartOfDay();
        LocalDateTime now = LocalDate.now().atTime(LocalTime.MAX);

        List<Object[]> topProducts = orderItemRepository.findTopSellingProducts();
        List<Object[]> leastProducts = orderItemRepository.findLeastSellingProducts();
        List<Product> lowStock = productRepository.findLowStockProducts();
        List<Order> weekOrders = orderRepository.findByDateRange(weekStart, now);

        List<String> bestSelling = new ArrayList<>();
        for (int i = 0; i < Math.min(3, topProducts.size()); i++) {
            Object[] row = topProducts.get(i);
            bestSelling.add(row[1] + " is a best-selling drink" +
                    (i == 0 ? " this week." : "."));
        }

        List<String> stockPredictions = new ArrayList<>();
        for (Product p : lowStock) {
            double dailyConsumption = estimateDailyConsumption(p.getId());
            if (dailyConsumption > 0) {
                int daysLeft = (int) (p.getStockQuantity() / dailyConsumption);
                stockPredictions.add(p.getName() + " stock may run out within " +
                        Math.max(1, daysLeft) + " days.");
            } else {
                stockPredictions.add("Only " + p.getStockQuantity() + " " +
                        p.getName() + " remaining.");
            }
        }

        List<String> slowMoving = new ArrayList<>();
        for (int i = Math.max(0, leastProducts.size() - 5); i < leastProducts.size(); i++) {
            Object[] row = leastProducts.get(i);
            slowMoving.add(row[1] + " is a slow-moving product.");
        }

        Map<Integer, Integer> hourlyCounts = new HashMap<>();
        for (Order o : weekOrders) {
            int hour = o.getCreatedAt().getHour();
            hourlyCounts.merge(hour, 1, Integer::sum);
        }

        String peakHours = "Most customer orders occur between ";
        int peakStart = hourlyCounts.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(e -> e.getKey())
                .orElse(21);
        peakHours += (peakStart - 1) + " PM and " + (peakStart + 1) + " PM.";

        Double thisWeekRevenue = orderRepository.sumRevenueByDateRange(weekStart, now);
        LocalDateTime lastWeekStart = weekStart.minusDays(7);
        LocalDateTime lastWeekEnd = weekStart.minusNanos(1);
        Double lastWeekRevenue = orderRepository.sumRevenueByDateRange(lastWeekStart, lastWeekEnd);

        String revenueTrend;
        if (lastWeekRevenue != null && lastWeekRevenue > 0 && thisWeekRevenue != null) {
            double change = ((thisWeekRevenue - lastWeekRevenue) / lastWeekRevenue) * 100;
            revenueTrend = String.format("Revenue has %s by %.1f%% compared to last week.",
                    change >= 0 ? "increased" : "decreased", Math.abs(change));
        } else {
            revenueTrend = "Revenue data is being collected.";
        }

        List<Order> recentOrders = orderRepository.findByDateRange(
                LocalDate.now().minusDays(7).atStartOfDay(), now);
        long eveningOrders = recentOrders.stream()
                .filter(o -> o.getCreatedAt().getHour() >= 18)
                .count();
        String behavior = eveningOrders > recentOrders.size() * 0.6 ?
                "Customers prefer evening and night hours for visits." :
                "Customer visits are spread throughout the day.";

        return AiInsight.builder()
                .bestSellingDrinks(bestSelling)
                .lowStockPredictions(stockPredictions)
                .slowMovingProducts(slowMoving)
                .peakHours(peakHours)
                .revenueTrend(revenueTrend)
                .customerBehavior(behavior)
                .build();
    }

    private double estimateDailyConsumption(Integer productId) {
        LocalDateTime sevenDaysAgo = LocalDate.now().minusDays(7).atStartOfDay();
        List<OrderItem> items = orderItemRepository.findByOrderId(productId);
        return 0;
    }
}
