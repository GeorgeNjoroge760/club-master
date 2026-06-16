package com.clubmaster.controller;

import com.clubmaster.dto.AiInsight;
import com.clubmaster.dto.DashboardStats;
import com.clubmaster.service.AiInsightService;
import com.clubmaster.service.DashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DashboardController {

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private AiInsightService aiInsightService;

    @GetMapping("/admin/dashboard/stats")
    public ResponseEntity<DashboardStats> getStats() {
        return ResponseEntity.ok(dashboardService.getDashboardStats());
    }

    @GetMapping("/admin/dashboard/revenue/daily")
    public ResponseEntity<List<Double>> getDailyRevenue(@RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(dashboardService.getDailyRevenue(days));
    }

    @GetMapping("/admin/dashboard/revenue/monthly")
    public ResponseEntity<List<Double>> getMonthlyRevenue(@RequestParam(defaultValue = "12") int months) {
        return ResponseEntity.ok(dashboardService.getMonthlyRevenue(months));
    }

    @GetMapping("/admin/dashboard/orders/daily")
    public ResponseEntity<List<Long>> getOrdersPerDay(@RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(dashboardService.getOrdersPerDay(days));
    }

    @GetMapping("/admin/dashboard/ai-insights")
    public ResponseEntity<AiInsight> getAiInsights() {
        return ResponseEntity.ok(aiInsightService.generateInsights());
    }
}
