package com.clubmaster.controller;

import com.clubmaster.entity.InventoryLog;
import com.clubmaster.entity.Product;
import com.clubmaster.entity.User;
import com.clubmaster.security.CustomUserDetailsService;
import com.clubmaster.service.ProductService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/inventory")
public class InventoryController {

    @Autowired
    private ProductService productService;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @GetMapping("/products")
    public ResponseEntity<List<Product>> getAllProducts() {
        return ResponseEntity.ok(productService.getAllProducts());
    }

    @GetMapping("/logs")
    public ResponseEntity<List<InventoryLog>> getInventoryLogs() {
        return ResponseEntity.ok(productService.getInventoryLogs());
    }

    @PutMapping("/products/{id}/stock")
    public ResponseEntity<?> updateStock(@PathVariable Integer id, @RequestParam Integer quantity,
                                          Authentication auth) {
        try {
            User user = userDetailsService.getCurrentUser(auth.getName());
            Product product = productService.updateStock(id, quantity, user);
            return ResponseEntity.ok(product);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
