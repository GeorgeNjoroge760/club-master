package com.clubmaster.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PageController {

    @GetMapping("/")
    public String home() {
        return "index";
    }

    @GetMapping("/login")
    public String login() {
        return "login";
    }

    @GetMapping("/register")
    public String register() {
        return "register";
    }

    @GetMapping("/dashboard")
    public String dashboard() {
        return "dashboard";
    }

    @GetMapping("/menu")
    public String menu() {
        return "customer/menu";
    }

    @GetMapping("/cart")
    public String cart() {
        return "customer/cart";
    }

    @GetMapping("/my-orders")
    public String myOrders() {
        return "customer/orders";
    }

    @GetMapping("/my-reservations")
    public String myReservations() {
        return "customer/reservations";
    }

    @GetMapping("/my-receipts")
    public String myReceipts() {
        return "customer/receipts";
    }

    @GetMapping("/profile")
    public String profile() {
        return "customer/profile";
    }

    @GetMapping("/loyalty")
    public String loyalty() {
        return "customer/loyalty";
    }

    @GetMapping("/admin/overview")
    public String adminOverview() {
        return "admin/dashboard";
    }

    @GetMapping("/admin/orders")
    public String adminOrders() {
        return "admin/orders";
    }

    @GetMapping("/admin/products")
    public String adminProducts() {
        return "admin/products";
    }

    @GetMapping("/admin/inventory")
    public String adminInventory() {
        return "admin/inventory";
    }

    @GetMapping("/admin/reservations")
    public String adminReservations() {
        return "admin/reservations";
    }

    @GetMapping("/admin/payments")
    public String adminPayments() {
        return "admin/payments";
    }

    @GetMapping("/admin/receipts")
    public String adminReceipts() {
        return "admin/receipts";
    }

    @GetMapping("/admin/reports")
    public String adminReports() {
        return "admin/reports";
    }

    @GetMapping("/admin/analytics")
    public String adminAnalytics() {
        return "admin/analytics";
    }

    @GetMapping("/admin/ai-insights")
    public String adminAiInsights() {
        return "admin/ai-insights";
    }

    @GetMapping("/admin/users")
    public String adminUsers() {
        return "admin/users";
    }

    @GetMapping("/admin/sales")
    public String adminSales() {
        return "admin/sales";
    }

    @GetMapping("/admin/notifications")
    public String adminNotifications() {
        return "admin/notifications";
    }
}
