package com.stockroom.stockroom.service;

import com.stockroom.stockroom.domain.IngredientEntity;
import com.stockroom.stockroom.domain.PurchaseOrderEntity;
import com.stockroom.stockroom.domain.PurchaseOrderStatus;
import com.stockroom.stockroom.domain.PurchaseRequestEntity;
import com.stockroom.stockroom.domain.PurchaseRequestStatus;
import com.stockroom.stockroom.domain.PropertyEntity;
import com.stockroom.stockroom.domain.RecipeEntity;
import com.stockroom.stockroom.domain.RecipeIngredientEntity;
import com.stockroom.stockroom.domain.StockTransactionEntity;
import com.stockroom.stockroom.domain.StockTransactionType;
import com.stockroom.stockroom.domain.StockUnit;
import com.stockroom.stockroom.domain.UserAccountEntity;
import com.stockroom.stockroom.domain.UserRole;
import com.stockroom.stockroom.dto.AuthResponse;
import com.stockroom.stockroom.dto.DashboardResponse;
import com.stockroom.stockroom.dto.IngredientResponse;
import com.stockroom.stockroom.dto.InventoryItemResponse;
import com.stockroom.stockroom.dto.LoginRequest;
import com.stockroom.stockroom.dto.PrepareDishRequest;
import com.stockroom.stockroom.dto.PurchaseOrderResponse;
import com.stockroom.stockroom.dto.PurchaseRequestCreateRequest;
import com.stockroom.stockroom.dto.PurchaseRequestDecisionRequest;
import com.stockroom.stockroom.dto.PurchaseRequestResponse;
import com.stockroom.stockroom.dto.RecipeIngredientResponse;
import com.stockroom.stockroom.dto.RecipeResponse;
import com.stockroom.stockroom.dto.TransactionResponse;
import com.stockroom.stockroom.dto.UserResponse;
import com.stockroom.stockroom.exception.InsufficientStockException;
import com.stockroom.stockroom.exception.NotFoundException;
import com.stockroom.stockroom.repository.IngredientRepository;
import com.stockroom.stockroom.repository.PurchaseOrderRepository;
import com.stockroom.stockroom.repository.PurchaseRequestRepository;
import com.stockroom.stockroom.repository.PropertyRepository;
import com.stockroom.stockroom.repository.RecipeIngredientRepository;
import com.stockroom.stockroom.repository.RecipeRepository;
import com.stockroom.stockroom.repository.StockTransactionRepository;
import com.stockroom.stockroom.repository.UserAccountRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class Phase1Service {

    private final AuthService authService;
    private final PropertyRepository propertyRepository;
    private final IngredientRepository ingredientRepository;
    private final RecipeRepository recipeRepository;
    private final RecipeIngredientRepository recipeIngredientRepository;
    private final StockTransactionRepository transactionRepository;
    private final PurchaseRequestRepository purchaseRequestRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final UserAccountRepository userAccountRepository;
    private final UnitConversionService unitConversionService;
    private final Clock clock;

    public Phase1Service(
            AuthService authService,
            PropertyRepository propertyRepository,
            IngredientRepository ingredientRepository,
            RecipeRepository recipeRepository,
            RecipeIngredientRepository recipeIngredientRepository,
            StockTransactionRepository transactionRepository,
            PurchaseRequestRepository purchaseRequestRepository,
            PurchaseOrderRepository purchaseOrderRepository,
            UserAccountRepository userAccountRepository,
            UnitConversionService unitConversionService,
            Clock clock
    ) {
        this.authService = authService;
        this.propertyRepository = propertyRepository;
        this.ingredientRepository = ingredientRepository;
        this.recipeRepository = recipeRepository;
        this.recipeIngredientRepository = recipeIngredientRepository;
        this.transactionRepository = transactionRepository;
        this.purchaseRequestRepository = purchaseRequestRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.userAccountRepository = userAccountRepository;
        this.unitConversionService = unitConversionService;
        this.clock = clock;
    }

    public AuthResponse login(LoginRequest request) {
        return authService.login(request);
    }

    public UserResponse me(String authorizationHeader) {
        return authService.toUserResponse(authService.requireUser(authorizationHeader));
    }

    public DashboardResponse dashboard(String authorizationHeader) {
        UserAccountEntity user = authService.requireUser(authorizationHeader);
        PropertyEntity property = activeProperty();
        Map<String, InventoryItemResponse> summary = summarizeInventory();
        List<InventoryItemResponse> lowStockItems = summary.values().stream()
                .filter(InventoryItemResponse::lowStock)
                .sorted(Comparator.comparing(InventoryItemResponse::currentQuantity))
                .toList();
        List<TransactionResponse> recentTransactions = listTransactions(property.getId()).stream().limit(10).toList();
        BigDecimal totalCurrentStock = summary.values().stream()
                .map(InventoryItemResponse::currentQuantity)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new DashboardResponse(
                property.getId(),
                user.getRole().name(),
                totalCurrentStock,
                summary.size(),
                lowStockItems.size(),
                lowStockItems,
                recentTransactions
        );
    }

    public List<IngredientResponse> ingredients() {
        return ingredientRepository.findByActiveTrueOrderByNameAsc().stream().map(this::toIngredientResponse).toList();
    }

    public List<RecipeResponse> recipes() {
        return recipeRepository.findByActiveTrueOrderByNameAsc().stream().map(this::toRecipeResponse).toList();
    }

    public List<InventoryItemResponse> inventory() {
        return summarizeInventory().values().stream().toList();
    }

    public List<TransactionResponse> transactions() {
        return listTransactions(activeProperty().getId());
    }

    @Transactional
    public TransactionResponse receiveStock(String authorizationHeader, Long ingredientId, BigDecimal quantity, StockUnit unit, String note) {
        // Only store keepers may record received deliveries
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.STORE_KEEPER);
        IngredientEntity ingredient = findIngredient(ingredientId);
        BigDecimal normalizedQuantity = unitConversionService.toBaseQuantity(ingredient, quantity.abs(), unit);
        return saveTransaction(activeProperty(), ingredient, user, StockTransactionType.RECEIVE, quantity.abs(), unit, normalizedQuantity, normalizedQuantity, note, "RECEIVE");
    }

    @Transactional
    public TransactionResponse issueStock(String authorizationHeader, Long ingredientId, BigDecimal quantity, StockUnit unit, String note) {
        // Only store keepers may issue stock
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.STORE_KEEPER);
        IngredientEntity ingredient = findIngredient(ingredientId);
        BigDecimal normalizedQuantity = unitConversionService.toBaseQuantity(ingredient, quantity.abs(), unit);
        BigDecimal signedDelta = normalizedQuantity.negate();
        ensureNotNegative(ingredient, signedDelta);
        return saveTransaction(activeProperty(), ingredient, user, StockTransactionType.ISSUE, quantity.abs(), unit, normalizedQuantity, signedDelta, note, "ISSUE");
    }
    
    @Transactional
    public TransactionResponse wasteStock(String authorizationHeader, Long ingredientId, BigDecimal quantity, StockUnit unit, String note) {
        // Only store keepers may record waste
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.STORE_KEEPER);
        IngredientEntity ingredient = findIngredient(ingredientId);
        BigDecimal normalizedQuantity = unitConversionService.toBaseQuantity(ingredient, quantity.abs(), unit);
        BigDecimal signedDelta = normalizedQuantity.negate();
        ensureNotNegative(ingredient, signedDelta);
        return saveTransaction(activeProperty(), ingredient, user, StockTransactionType.WASTE, quantity.abs(), unit, normalizedQuantity, signedDelta, note, "WASTE");
    }
    
    @Transactional
    public TransactionResponse adjustStock(String authorizationHeader, Long ingredientId, BigDecimal actualQuantity, StockUnit unit, String note) {
        // Only F&B managers may perform reconciliations / adjustments
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.F_AND_B_MANAGER);
        IngredientEntity ingredient = findIngredient(ingredientId);
        BigDecimal normalizedActual = unitConversionService.toBaseQuantity(ingredient, actualQuantity.abs(), unit);
        
        BigDecimal currentBalance = currentBalance(activeProperty().getId(), ingredient.getId());
        BigDecimal variance = normalizedActual.subtract(currentBalance);
        
        if (variance.compareTo(BigDecimal.ZERO) == 0) {
            throw new IllegalArgumentException("Actual quantity matches expected stock. No adjustment needed.");
        }
        
        return saveTransaction(activeProperty(), ingredient, user, StockTransactionType.ADJUST, variance.abs(), ingredient.getBaseUnit(), variance.abs(), variance, note, "RECONCILIATION");
    }

    @Transactional
    public List<TransactionResponse> prepareDish(String authorizationHeader, Long recipeId, PrepareDishRequest request) {
        // Only chefs may prepare dishes
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.CHEF);
        RecipeEntity recipe = recipeRepository.findById(recipeId).orElseThrow(() -> new NotFoundException("Recipe not found: " + recipeId));
        List<RecipeIngredientEntity> items = recipeIngredientRepository.findByRecipe_IdOrderByIdAsc(recipeId);
        if (items.isEmpty()) {
            throw new NotFoundException("Recipe has no ingredients: " + recipe.getName());
        }
        List<TransactionResponse> results = new java.util.ArrayList<>();
        for (RecipeIngredientEntity item : items) {
            IngredientEntity ingredient = item.getIngredient();
            BigDecimal scaledAmount = item.getQuantity().multiply(request.quantity());
            BigDecimal normalizedQuantity = unitConversionService.toBaseQuantity(ingredient, scaledAmount, item.getUnit());
            BigDecimal signedDelta = normalizedQuantity.negate();
            ensureNotNegative(ingredient, signedDelta);
            results.add(saveTransaction(activeProperty(), ingredient, user, StockTransactionType.CONSUME, scaledAmount, item.getUnit(), normalizedQuantity, signedDelta, "Prepared " + recipe.getName(), recipe.getName()));
        }
        return results;
    }

    @Transactional
    public List<TransactionResponse> prepareDishFromPos(String recipeName, BigDecimal quantity) {
        RecipeEntity recipe = recipeRepository.findByActiveTrueOrderByNameAsc().stream()
                .filter(r -> r.getName().equalsIgnoreCase(recipeName))
                .findFirst()
                .orElse(null);
        if (recipe == null) {
            System.out.println("No matching active recipe found in Stockroom for dish: " + recipeName);
            return List.of();
        }
        UserAccountEntity chefUser = userAccountRepository.findByUsernameIgnoreCase("chef")
                .orElseThrow(() -> new NotFoundException("Default chef user not found"));

        List<RecipeIngredientEntity> items = recipeIngredientRepository.findByRecipe_IdOrderByIdAsc(recipe.getId());
        List<TransactionResponse> results = new java.util.ArrayList<>();
        for (RecipeIngredientEntity item : items) {
            IngredientEntity ingredient = item.getIngredient();
            BigDecimal scaledAmount = item.getQuantity().multiply(quantity);
            BigDecimal normalizedQuantity = unitConversionService.toBaseQuantity(ingredient, scaledAmount, item.getUnit());
            BigDecimal signedDelta = normalizedQuantity.negate();
            ensureNotNegative(ingredient, signedDelta);
            results.add(saveTransaction(activeProperty(), ingredient, chefUser, StockTransactionType.CONSUME, scaledAmount, item.getUnit(), normalizedQuantity, signedDelta, "POS Prepared " + recipe.getName(), recipe.getName()));
        }
        return results;
    }


    @Transactional
    public PurchaseRequestResponse createPurchaseRequest(String authorizationHeader, PurchaseRequestCreateRequest request) {
        // Only chefs may create purchase requests (manager reviews and approves)
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.CHEF);
        IngredientEntity ingredient = findIngredient(request.ingredientId());
        PropertyEntity property = activeProperty();
        PurchaseRequestEntity entity = new PurchaseRequestEntity();
        entity.setProperty(property);
        entity.setIngredient(ingredient);
        entity.setRequestedBy(user);
        entity.setRequestedQuantity(request.quantity().abs());
        entity.setUnit(request.unit());
        entity.setCurrentStock(currentBalance(property.getId(), ingredient.getId()));
        entity.setParLevel(ingredient.getParLevel());
        entity.setStatus(PurchaseRequestStatus.PENDING);
        entity.setReason(emptyToNull(request.reason()));
        entity.setRequestedAt(OffsetDateTime.now(clock));
        return toPurchaseRequestResponse(purchaseRequestRepository.save(entity));
    }

    public List<PurchaseRequestResponse> purchaseRequests(String authorizationHeader) {
        UserAccountEntity user = authService.requireUser(authorizationHeader);
        if (user.getRole() == UserRole.PURCHASE_MANAGER) {
            return purchaseRequestRepository.findByStatusOrderByRequestedAtDesc(PurchaseRequestStatus.APPROVED).stream().map(this::toPurchaseRequestResponse).toList();
        }
        return purchaseRequestRepository.findAll().stream().map(this::toPurchaseRequestResponse).sorted(Comparator.comparing(PurchaseRequestResponse::requestedAt).reversed()).toList();
    }

    @Transactional
    public PurchaseRequestResponse approvePurchaseRequest(String authorizationHeader, Long requestId, PurchaseRequestDecisionRequest request) {
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.F_AND_B_MANAGER);
        PurchaseRequestEntity entity = purchaseRequestRepository.findById(requestId).orElseThrow(() -> new NotFoundException("Purchase request not found: " + requestId));
        entity.setStatus(PurchaseRequestStatus.APPROVED);
        entity.setReviewedBy(user);
        entity.setReviewedAt(OffsetDateTime.now(clock));
        entity.setReviewNote(emptyToNull(request.reviewNote()));
        return toPurchaseRequestResponse(purchaseRequestRepository.save(entity));
    }

    @Transactional
    public PurchaseRequestResponse rejectPurchaseRequest(String authorizationHeader, Long requestId, PurchaseRequestDecisionRequest request) {
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.F_AND_B_MANAGER);
        PurchaseRequestEntity entity = purchaseRequestRepository.findById(requestId).orElseThrow(() -> new NotFoundException("Purchase request not found: " + requestId));
        entity.setStatus(PurchaseRequestStatus.REJECTED);
        entity.setReviewedBy(user);
        entity.setReviewedAt(OffsetDateTime.now(clock));
        entity.setReviewNote(emptyToNull(request.reviewNote()));
        return toPurchaseRequestResponse(purchaseRequestRepository.save(entity));
    }

    @Transactional
    public PurchaseOrderResponse createPurchaseOrder(String authorizationHeader, Long requestId) {
        UserAccountEntity user = authService.requireRole(authorizationHeader, UserRole.PURCHASE_MANAGER);
        PurchaseRequestEntity request = purchaseRequestRepository.findById(requestId).orElseThrow(() -> new NotFoundException("Purchase request not found: " + requestId));
        if (request.getStatus() != PurchaseRequestStatus.APPROVED) {
            throw new InsufficientStockException("Only approved requests can become purchase orders");
        }
        PurchaseOrderEntity entity = new PurchaseOrderEntity();
        entity.setProperty(activeProperty());
        entity.setPurchaseRequest(request);
        entity.setCreatedBy(user);
        entity.setOrderNumber("PO-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        entity.setStatus(PurchaseOrderStatus.CREATED);
        entity.setCreatedAt(OffsetDateTime.now(clock));
        return toPurchaseOrderResponse(purchaseOrderRepository.save(entity));
    }

    public List<PurchaseOrderResponse> purchaseOrders(String authorizationHeader) {
        // Change from requireRole to requireUser so any logged-in user can load the app without crashing
        authService.requireUser(authorizationHeader);
        return purchaseOrderRepository.findByProperty_IdOrderByCreatedAtDesc(activeProperty().getId()).stream().map(this::toPurchaseOrderResponse).toList();
    }

    private List<TransactionResponse> listTransactions(Long propertyId) {
        return transactionRepository.findByProperty_IdOrderByOccurredAtDescIdDesc(propertyId).stream().map(this::toTransactionResponse).toList();
    }

    private Map<String, InventoryItemResponse> summarizeInventory() {
        List<StockTransactionEntity> transactions = transactionRepository.findByProperty_IdOrderByOccurredAtDescIdDesc(activeProperty().getId());
        List<IngredientEntity> ingredients = ingredientRepository.findByActiveTrueOrderByNameAsc();
        Map<String, BigDecimal> balanceByKey = new LinkedHashMap<>();
        for (StockTransactionEntity transaction : transactions) {
            String key = inventoryKey(transaction.getProperty().getId(), transaction.getIngredient().getId());
            balanceByKey.merge(key, transaction.getSignedBaseQuantity(), BigDecimal::add);
        }
        Map<String, InventoryItemResponse> summaries = new LinkedHashMap<>();
        for (IngredientEntity ingredient : ingredients) {
            String key = inventoryKey(activeProperty().getId(), ingredient.getId());
            BigDecimal currentQuantity = balanceByKey.getOrDefault(key, BigDecimal.ZERO);
            boolean lowStock = currentQuantity.compareTo(ingredient.getParLevel()) < 0;
            summaries.put(key, new InventoryItemResponse(
                    activeProperty().getId(),
                    activeProperty().getDisplayName(),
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
        return summaries;
    }

    private TransactionResponse saveTransaction(PropertyEntity property, IngredientEntity ingredient, UserAccountEntity user, StockTransactionType type, BigDecimal quantity, StockUnit unit, BigDecimal baseQuantity, BigDecimal signedBaseQuantity, String note, String reference) {
        StockTransactionEntity entity = new StockTransactionEntity();
        entity.setProperty(property);
        entity.setIngredient(ingredient);
        entity.setCreatedBy(user);
        entity.setTransactionType(type);
        entity.setQuantity(quantity);
        entity.setUnit(unit);
        entity.setBaseQuantity(baseQuantity);
        entity.setSignedBaseQuantity(signedBaseQuantity);
        entity.setReferenceType(reference);
        entity.setReferenceNumber(reference);
        entity.setNote(note);
        entity.setOccurredAt(OffsetDateTime.now(clock));
        entity.setCreatedAt(OffsetDateTime.now(clock));
        return toTransactionResponse(transactionRepository.save(entity));
    }

    private void ensureNotNegative(IngredientEntity ingredient, BigDecimal signedDelta) {
        BigDecimal currentBalance = currentBalance(activeProperty().getId(), ingredient.getId());
        if (currentBalance.add(signedDelta).compareTo(BigDecimal.ZERO) < 0) {
            throw new InsufficientStockException("Stock would go negative for " + ingredient.getName());
        }
    }

    private BigDecimal currentBalance(Long propertyId, Long ingredientId) {
        return transactionRepository.findByProperty_IdOrderByOccurredAtDescIdDesc(propertyId).stream()
                .filter(transaction -> Objects.equals(transaction.getIngredient().getId(), ingredientId))
                .map(StockTransactionEntity::getSignedBaseQuantity)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private PropertyEntity activeProperty() {
        return propertyRepository.findByActiveTrueOrderByDisplayNameAsc().stream()
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Active property not found"));
    }

    private IngredientEntity findIngredient(Long ingredientId) {
        return ingredientRepository.findById(ingredientId)
                .filter(IngredientEntity::isActive)
                .orElseThrow(() -> new NotFoundException("Ingredient not found: " + ingredientId));
    }

    private IngredientResponse toIngredientResponse(IngredientEntity ingredient) {
        return new IngredientResponse(ingredient.getId(), ingredient.getName(), ingredient.getCategory(), ingredient.getBaseUnit(), ingredient.getParLevel(), ingredient.getReorderLevel(), ingredient.getPackSize(), ingredient.isActive());
    }

    private RecipeResponse toRecipeResponse(RecipeEntity recipe) {
        List<RecipeIngredientResponse> items = recipeIngredientRepository.findByRecipe_IdOrderByIdAsc(recipe.getId()).stream().map(item -> new RecipeIngredientResponse(item.getIngredient().getId(), item.getIngredient().getName(), item.getQuantity(), item.getUnit())).toList();
        return new RecipeResponse(recipe.getId(), recipe.getName(), items);
    }

    private TransactionResponse toTransactionResponse(StockTransactionEntity transaction) {
        return new TransactionResponse(transaction.getId(), transaction.getProperty().getId(), transaction.getProperty().getDisplayName(), transaction.getIngredient().getId(), transaction.getIngredient().getName(), transaction.getTransactionType(), transaction.getQuantity(), transaction.getUnit(), transaction.getBaseQuantity(), transaction.getSignedBaseQuantity(), transaction.getReferenceType(), transaction.getReferenceNumber(), transaction.getNote(), transaction.getOccurredAt());
    }

    private PurchaseRequestResponse toPurchaseRequestResponse(PurchaseRequestEntity entity) {
        return new PurchaseRequestResponse(entity.getId(), entity.getIngredient().getId(), entity.getIngredient().getName(), entity.getRequestedQuantity(), entity.getUnit(), entity.getCurrentStock(), entity.getParLevel(), entity.getStatus(), entity.getReason(), entity.getReviewNote(), entity.getRequestedBy().getDisplayName(), entity.getReviewedBy() == null ? null : entity.getReviewedBy().getDisplayName(), entity.getRequestedAt(), entity.getReviewedAt());
    }

    private PurchaseOrderResponse toPurchaseOrderResponse(PurchaseOrderEntity entity) {
        return new PurchaseOrderResponse(entity.getId(), entity.getOrderNumber(), entity.getPurchaseRequest().getId(), entity.getPurchaseRequest().getIngredient().getName(), entity.getStatus(), entity.getCreatedBy().getDisplayName(), entity.getCreatedAt());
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