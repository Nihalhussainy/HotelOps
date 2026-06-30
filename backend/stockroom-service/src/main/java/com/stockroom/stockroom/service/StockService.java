package com.stockroom.stockroom.service;

import com.stockroom.stockroom.domain.IngredientEntity;
import com.stockroom.stockroom.domain.PropertyEntity;
import com.stockroom.stockroom.domain.StockTransactionEntity;
import com.stockroom.stockroom.domain.StockTransactionType;
import com.stockroom.stockroom.dto.DashboardResponse;
import com.stockroom.stockroom.dto.IngredientResponse;
import com.stockroom.stockroom.dto.InventoryItemResponse;
import com.stockroom.stockroom.dto.PropertyResponse;
import com.stockroom.stockroom.dto.TransactionRequest;
import com.stockroom.stockroom.dto.TransactionResponse;
import com.stockroom.stockroom.exception.InsufficientStockException;
import com.stockroom.stockroom.exception.NotFoundException;
import com.stockroom.stockroom.repository.IngredientRepository;
import com.stockroom.stockroom.repository.PropertyRepository;
import com.stockroom.stockroom.repository.StockTransactionRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class StockService {

    private final PropertyRepository propertyRepository;
    private final IngredientRepository ingredientRepository;
    private final StockTransactionRepository transactionRepository;
    private final UnitConversionService unitConversionService;
    private final Clock clock;

    public StockService(
            PropertyRepository propertyRepository,
            IngredientRepository ingredientRepository,
            StockTransactionRepository transactionRepository,
            UnitConversionService unitConversionService,
            Clock clock
    ) {
        this.propertyRepository = propertyRepository;
        this.ingredientRepository = ingredientRepository;
        this.transactionRepository = transactionRepository;
        this.unitConversionService = unitConversionService;
        this.clock = clock;
    }

    public List<PropertyResponse> listProperties() {
        return propertyRepository.findByActiveTrueOrderByDisplayNameAsc().stream()
                .map(property -> new PropertyResponse(property.getId(), property.getCode(), property.getName()))
                .toList();
    }

    public List<IngredientResponse> listIngredients() {
        return ingredientRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(this::toIngredientResponse)
                .toList();
    }

    public List<TransactionResponse> listTransactions(Long propertyId) {
        List<StockTransactionEntity> transactions = propertyId == null
                ? transactionRepository.findAllByOrderByOccurredAtDescIdDesc()
                : transactionRepository.findByProperty_IdOrderByOccurredAtDescIdDesc(propertyId);
        return transactions.stream().map(this::toTransactionResponse).toList();
    }

    public List<InventoryItemResponse> getInventorySummary(Long propertyId) {
        return summarizeInventory(propertyId).values().stream()
                .sorted(Comparator.comparing(InventoryItemResponse::propertyName)
                        .thenComparing(InventoryItemResponse::ingredientName))
                .toList();
    }

    public DashboardResponse getDashboard(Long propertyId) {
        Map<String, InventoryItemResponse> summary = summarizeInventory(propertyId);
        List<InventoryItemResponse> lowStockItems = summary.values().stream()
                .filter(InventoryItemResponse::lowStock)
                .sorted(Comparator.comparing(InventoryItemResponse::currentQuantity))
                .limit(8)
                .toList();

        List<TransactionResponse> recentTransactions = listTransactions(propertyId).stream()
                .limit(10)
                .toList();

        BigDecimal totalCurrentStock = summary.values().stream()
                .map(InventoryItemResponse::currentQuantity)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        PropertyEntity property = propertyId == null ? null : findProperty(propertyId);
        return new DashboardResponse(
                property == null ? null : property.getId(),
                property == null ? "All properties" : property.getName(),
                totalCurrentStock,
                summary.size(),
                lowStockItems.size(),
                lowStockItems,
                recentTransactions
        );
    }

    @Transactional
    public TransactionResponse recordTransaction(TransactionRequest request) {
        PropertyEntity property = findProperty(request.propertyId());
        IngredientEntity ingredient = findIngredient(request.ingredientId());
        BigDecimal normalizedQuantity = unitConversionService.toBaseQuantity(ingredient, request.quantity().abs(), request.unit());
        BigDecimal signedDelta = signedDelta(request.transactionType(), request.quantity(), normalizedQuantity);
        BigDecimal currentBalance = currentBalance(property.getId(), ingredient.getId());
        BigDecimal newBalance = currentBalance.add(signedDelta);

        if (newBalance.compareTo(BigDecimal.ZERO) < 0) {
            throw new InsufficientStockException("Transaction would make " + ingredient.getName() + " negative for " + property.getName());
        }

        StockTransactionEntity entity = new StockTransactionEntity();
        entity.setProperty(property);
        entity.setIngredient(ingredient);
        entity.setTransactionType(request.transactionType());
        entity.setQuantity(request.quantity().abs());
        entity.setUnit(request.unit());
        entity.setBaseQuantity(normalizedQuantity);
        entity.setSignedBaseQuantity(signedDelta);
        entity.setReferenceType(emptyToNull(request.referenceType()));
        entity.setReferenceNumber(emptyToNull(request.referenceNumber()));
        entity.setNote(emptyToNull(request.note()));
        entity.setOccurredAt(request.occurredAt() == null ? OffsetDateTime.now(clock) : request.occurredAt());

        return toTransactionResponse(transactionRepository.save(entity));
    }

    private Map<String, InventoryItemResponse> summarizeInventory(Long propertyId) {
        List<StockTransactionEntity> transactions = propertyId == null
                ? transactionRepository.findAll(Sort.by(Sort.Direction.DESC, "occurredAt", "id"))
                : transactionRepository.findByProperty_IdOrderByOccurredAtDescIdDesc(propertyId);
        List<IngredientEntity> ingredients = ingredientRepository.findByActiveTrueOrderByNameAsc();
        List<PropertyEntity> properties = propertyId == null
                ? propertyRepository.findByActiveTrueOrderByDisplayNameAsc()
                : List.of(findProperty(propertyId));

        Map<String, BigDecimal> balanceByKey = new LinkedHashMap<>();
        for (StockTransactionEntity transaction : transactions) {
            String key = inventoryKey(transaction.getProperty().getId(), transaction.getIngredient().getId());
            balanceByKey.merge(key, transaction.getSignedBaseQuantity(), BigDecimal::add);
        }

        Map<Long, IngredientEntity> ingredientById = ingredients.stream()
                .collect(Collectors.toMap(IngredientEntity::getId, Function.identity()));
        Map<Long, PropertyEntity> propertyById = properties.stream()
                .collect(Collectors.toMap(PropertyEntity::getId, Function.identity()));

        Map<String, InventoryItemResponse> summaries = new LinkedHashMap<>();
        for (PropertyEntity property : properties) {
            for (IngredientEntity ingredient : ingredients) {
                String key = inventoryKey(property.getId(), ingredient.getId());
                BigDecimal currentQuantity = balanceByKey.getOrDefault(key, BigDecimal.ZERO);
                boolean lowStock = currentQuantity.compareTo(ingredient.getReorderLevel()) <= 0;
                summaries.put(key, new InventoryItemResponse(
                        property.getId(),
                        property.getName(),
                        ingredient.getId(),
                        ingredient.getName(),
                        ingredient.getCategory(),
                        ingredient.getBaseUnit(),
                        currentQuantity,
                        ingredient.getParLevel(),
                        ingredient.getReorderLevel(),
                        lowStock
                ));
            }
        }

        return summaries;
    }

    private BigDecimal currentBalance(Long propertyId, Long ingredientId) {
        return transactionRepository.findByProperty_IdOrderByOccurredAtDescIdDesc(propertyId).stream()
                .filter(transaction -> Objects.equals(transaction.getIngredient().getId(), ingredientId))
                .map(StockTransactionEntity::getSignedBaseQuantity)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal signedDelta(StockTransactionType type, BigDecimal quantity, BigDecimal normalizedQuantity) {
        return switch (type) {
            case RECEIVE -> normalizedQuantity;
            case ISSUE, CONSUME, WASTE -> normalizedQuantity.negate();
            case ADJUST -> quantity.signum() >= 0 ? normalizedQuantity : normalizedQuantity.negate();
        };
    }

    private PropertyEntity findProperty(Long propertyId) {
        return propertyRepository.findById(propertyId)
                .filter(PropertyEntity::isActive)
                .orElseThrow(() -> new NotFoundException("Property not found: " + propertyId));
    }

    private IngredientEntity findIngredient(Long ingredientId) {
        return ingredientRepository.findById(ingredientId)
                .filter(IngredientEntity::isActive)
                .orElseThrow(() -> new NotFoundException("Ingredient not found: " + ingredientId));
    }

    private IngredientResponse toIngredientResponse(IngredientEntity ingredient) {
        return new IngredientResponse(
                ingredient.getId(),
                ingredient.getName(),
                ingredient.getCategory(),
                ingredient.getBaseUnit(),
                ingredient.getParLevel(),
                ingredient.getReorderLevel(),
                ingredient.getPackSize(),
                ingredient.isActive()
        );
    }

    private TransactionResponse toTransactionResponse(StockTransactionEntity transaction) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getProperty().getId(),
                transaction.getProperty().getName(),
                transaction.getIngredient().getId(),
                transaction.getIngredient().getName(),
                transaction.getTransactionType(),
                transaction.getQuantity(),
                transaction.getUnit(),
                transaction.getBaseQuantity(),
                transaction.getSignedBaseQuantity(),
                transaction.getReferenceType(),
                transaction.getReferenceNumber(),
                transaction.getNote(),
                transaction.getOccurredAt()
        );
    }

    private String inventoryKey(Long propertyId, Long ingredientId) {
        return propertyId + ":" + ingredientId;
    }

    private String emptyToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
