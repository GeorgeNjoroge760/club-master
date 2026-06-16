package com.clubmaster.service;

import com.clubmaster.dto.DashboardStats;
import com.clubmaster.entity.Product;
import com.clubmaster.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private UserRepository userRepository;

    public DashboardStats getDashboardStats() {
        LocalDateTime todayStart = LocalDate.now().atStartOfDay();
        LocalDateTime todayEnd = LocalDate.now().atTime(LocalTime.MAX);
        LocalDateTime weekStart = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).atStartOfDay();
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        LocalDateTime yearStart = LocalDate.now().withDayOfYear(1).atStartOfDay();

        List<Product> lowStockProducts = productRepository.findLowStockProducts();
        List<Object[]> topSellingRaw = orderItemRepository.findTopSellingProducts();

        List<DashboardStats.TopProduct> topProducts = new ArrayList<>();
        for (int i = 0; i < Math.min(5, topSellingRaw.size()); i++) {
            Object[] row = topSellingRaw.get(i);
            topProducts.add(DashboardStats.TopProduct.builder()
                    .id((Integer) row[0])
                    .name((String) row[1])
                    .totalSold((Long) row[2])
                    .build());
        }

        return DashboardStats.builder()
                .revenueToday(orderRepository.sumRevenueByDateRange(todayStart, todayEnd))
                .revenueThisWeek(orderRepository.sumRevenueByDateRange(weekStart, todayEnd))
                .revenueThisMonth(orderRepository.sumRevenueByDateRange(monthStart, todayEnd))
                .revenueThisYear(orderRepository.sumRevenueByDateRange(yearStart, todayEnd))
                .totalOrders(orderRepository.count())
                .pendingOrders(orderRepository.countByStatus("PENDING"))
                .completedOrders(orderRepository.countByStatus("DELIVERED"))
                .activeReservations(reservationRepository.countByStatus("CONFIRMED"))
                .totalCustomers(userRepository.countByIsActiveTrue())
                .lowStockProducts(lowStockProducts.stream()
                        .map(p -> DashboardStats.ProductStock.builder()
                                .id(p.getId())
                                .name(p.getName())
                                .stockQuantity(p.getStockQuantity())
                                .minStockLevel(p.getMinStockLevel())
                                .build())
                        .collect(Collectors.toList()))
                .topSellingProducts(topProducts)
                .build();
    }

    public List<Double> getDailyRevenue(int days) {
        List<Double> revenues = new ArrayList<>();
        for (int i = days - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            LocalDateTime start = date.atStartOfDay();
            LocalDateTime end = date.atTime(LocalTime.MAX);
            revenues.add(orderRepository.sumRevenueByDateRange(start, end));
        }
        return revenues;
    }

    public List<Double> getMonthlyRevenue(int months) {
        List<Double> revenues = new ArrayList<>();
        for (int i = months - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusMonths(i);
            LocalDateTime start = date.withDayOfMonth(1).atStartOfDay();
            LocalDateTime end = date.withDayOfMonth(date.lengthOfMonth()).atTime(LocalTime.MAX);
            revenues.add(orderRepository.sumRevenueByDateRange(start, end));
        }
        return revenues;
    }

    public List<Long> getOrdersPerDay(int days) {
        List<Long> counts = new ArrayList<>();
        for (int i = days - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            LocalDateTime start = date.atStartOfDay();
            LocalDateTime end = date.atTime(LocalTime.MAX);
            counts.add(orderRepository.countByDateRange(start, end));
        }
        return counts;
    }

    public List<Object[]> getPaymentBreakdown() {
        LocalDateTime start = LocalDate.now().atStartOfDay();
        LocalDateTime end = LocalDate.now().atTime(LocalTime.MAX);
        return null;
    }
}
