package com.clubmaster.service;

import com.clubmaster.entity.Category;
import com.clubmaster.entity.InventoryLog;
import com.clubmaster.entity.Product;
import com.clubmaster.entity.User;
import com.clubmaster.repository.CategoryRepository;
import com.clubmaster.repository.InventoryLogRepository;
import com.clubmaster.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private InventoryLogRepository inventoryLogRepository;

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public List<Product> getAvailableProducts() {
        return productRepository.findAvailableProducts();
    }

    public Product getProductById(Integer id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
    }

    public List<Product> getProductsByCategory(Integer categoryId) {
        return productRepository.findByCategoryId(categoryId);
    }

    public List<Product> searchProducts(String query) {
        return productRepository.findByNameContainingIgnoreCase(query);
    }

    public List<Product> getLowStockProducts() {
        return productRepository.findLowStockProducts();
    }

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    @Transactional
    public Product saveProduct(Product product) {
        return productRepository.save(product);
    }

    @Transactional
    public Product updateProduct(Integer id, Product productDetails) {
        Product product = getProductById(id);
        product.setName(productDetails.getName());
        product.setCategory(productDetails.getCategory());
        product.setDescription(productDetails.getDescription());
        product.setPrice(productDetails.getPrice());
        product.setIsAvailable(productDetails.getIsAvailable());
        return productRepository.save(product);
    }

    @Transactional
    public Product updateStock(Integer id, Integer newStock, User user) {
        Product product = getProductById(id);
        Integer previousStock = product.getStockQuantity();

        InventoryLog log = InventoryLog.builder()
                .product(product)
                .productName(product.getName())
                .previousStock(previousStock)
                .newStock(newStock)
                .quantityChanged(newStock - previousStock)
                .changeType(newStock > previousStock ? "ADDED" : "REMOVED")
                .user(user)
                .notes("Manual stock update")
                .build();
        inventoryLogRepository.save(log);

        product.setStockQuantity(newStock);
        return productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(Integer id) {
        productRepository.deleteById(id);
    }

    @Transactional
    public Product deductStock(Integer productId, Integer quantity, User user) {
        Product product = getProductById(productId);
        Integer previousStock = product.getStockQuantity();
        Integer newStock = previousStock - quantity;

        if (newStock < 0) {
            throw new RuntimeException("Insufficient stock for product: " + product.getName());
        }

        InventoryLog log = InventoryLog.builder()
                .product(product)
                .productName(product.getName())
                .previousStock(previousStock)
                .newStock(newStock)
                .quantityChanged(-quantity)
                .changeType("SOLD")
                .user(user)
                .notes("Order delivery - quantity deducted")
                .build();
        inventoryLogRepository.save(log);

        product.setStockQuantity(newStock);
        return productRepository.save(product);
    }

    public List<InventoryLog> getInventoryLogs() {
        return inventoryLogRepository.findAllByOrderByCreatedAtDesc();
    }
}
