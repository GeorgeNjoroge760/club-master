package com.clubmaster.controller;

import com.clubmaster.dto.ApiResponse;
import com.clubmaster.dto.OrderRequest;
import com.clubmaster.entity.Order;
import com.clubmaster.entity.OrderItem;
import com.clubmaster.entity.User;
import com.clubmaster.security.CustomUserDetailsService;
import com.clubmaster.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class OrderController {

    @Autowired
    private OrderService orderService;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @PostMapping("/customer/orders")
    public ResponseEntity<?> placeOrder(@RequestBody OrderRequest request, Authentication auth) {
        try {
            User customer = userDetailsService.getCurrentUser(auth.getName());
            Order order = orderService.placeOrder(request, customer);
            return ResponseEntity.ok(ApiResponse.success("Order placed successfully", order));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/customer/orders")
    public ResponseEntity<List<Order>> getMyOrders(Authentication auth) {
        User customer = userDetailsService.getCurrentUser(auth.getName());
        return ResponseEntity.ok(orderService.getCustomerOrders(customer.getId()));
    }

    @GetMapping("/customer/orders/{orderNumber}")
    public ResponseEntity<Order> getOrder(@PathVariable String orderNumber) {
        return ResponseEntity.ok(orderService.getOrderByNumber(orderNumber));
    }

    @GetMapping("/customer/orders/{orderId}/items")
    public ResponseEntity<List<OrderItem>> getOrderItems(@PathVariable Integer orderId) {
        return ResponseEntity.ok(orderService.getOrderItems(orderId));
    }

    @GetMapping("/admin/orders")
    public ResponseEntity<List<Order>> getAllOrders() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @PutMapping("/admin/orders/{orderNumber}/status")
    public ResponseEntity<?> updateOrderStatus(@PathVariable String orderNumber,
                                                @RequestParam String status,
                                                Authentication auth) {
        try {
            User user = userDetailsService.getCurrentUser(auth.getName());
            Order order = orderService.updateOrderStatus(orderNumber, status, user);
            return ResponseEntity.ok(ApiResponse.success("Order status updated", order));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/admin/orders/top-products")
    public ResponseEntity<List<Object[]>> getTopProducts() {
        return ResponseEntity.ok(orderService.getTopSellingProducts());
    }
}
