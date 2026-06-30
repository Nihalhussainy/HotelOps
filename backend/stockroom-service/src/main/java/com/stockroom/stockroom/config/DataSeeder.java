package com.stockroom.stockroom.config;

import com.stockroom.stockroom.domain.IngredientEntity;
import com.stockroom.stockroom.domain.PropertyEntity;
import com.stockroom.stockroom.domain.RecipeEntity;
import com.stockroom.stockroom.domain.RecipeIngredientEntity;
import com.stockroom.stockroom.domain.StockTransactionEntity;
import com.stockroom.stockroom.domain.StockTransactionType;
import com.stockroom.stockroom.domain.StockUnit;
import com.stockroom.stockroom.domain.UserAccountEntity;
import com.stockroom.stockroom.domain.UserRole;
import com.stockroom.stockroom.repository.IngredientRepository;
import com.stockroom.stockroom.repository.PropertyRepository;
import com.stockroom.stockroom.repository.RecipeIngredientRepository;
import com.stockroom.stockroom.repository.RecipeRepository;
import com.stockroom.stockroom.repository.StockTransactionRepository;
import com.stockroom.stockroom.repository.UserAccountRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seed(
            PropertyRepository propertyRepository,
            IngredientRepository ingredientRepository,
            RecipeRepository recipeRepository,
            RecipeIngredientRepository recipeIngredientRepository,
            StockTransactionRepository stockTransactionRepository,
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            Clock clock
    ) {
        return args -> {
            PropertyEntity property = propertyRepository.findByActiveTrueOrderByDisplayNameAsc().stream().findFirst().orElseGet(() -> {
                PropertyEntity entity = new PropertyEntity();
                entity.setCode("HOTEL-A");
                entity.setName("Hotel A");
                entity.setActive(true);
                return propertyRepository.save(entity);
            });
            property.setCode("HOTEL-A");
            property.setName("Hotel A");
            property.setActive(true);
            propertyRepository.save(property);
            propertyRepository.findAll().stream().filter(item -> !item.getId().equals(property.getId())).forEach(item -> {
                item.setActive(false);
                propertyRepository.save(item);
            });

            seedUser(userAccountRepository, passwordEncoder, "storekeeper", "Store Keeper", UserRole.STORE_KEEPER, "store123");
            seedUser(userAccountRepository, passwordEncoder, "chef", "Chef", UserRole.CHEF, "chef123");
            seedUser(userAccountRepository, passwordEncoder, "fbmanager", "F&B Manager", UserRole.F_AND_B_MANAGER, "manager123");
            seedUser(userAccountRepository, passwordEncoder, "purchasemanager", "Purchase Manager", UserRole.PURCHASE_MANAGER, "purchase123");

            List<IngredientEntity> ingredients = List.of(
                    seedIngredient(ingredientRepository, "Chicken", "Protein", StockUnit.KG, new BigDecimal("30"), new BigDecimal("18")),
                    seedIngredient(ingredientRepository, "Mutton", "Protein", StockUnit.KG, new BigDecimal("20"), new BigDecimal("12")),
                    seedIngredient(ingredientRepository, "Rice", "Dry Goods", StockUnit.KG, new BigDecimal("80"), new BigDecimal("40")),
                    seedIngredient(ingredientRepository, "Onion", "Produce", StockUnit.KG, new BigDecimal("25"), new BigDecimal("12")),
                    seedIngredient(ingredientRepository, "Tomato", "Produce", StockUnit.KG, new BigDecimal("25"), new BigDecimal("12")),
                    seedIngredient(ingredientRepository, "Cooking Oil", "Pantry", StockUnit.L, new BigDecimal("20"), new BigDecimal("10"))
            );

            RecipeEntity chickenBiryani = seedRecipe(recipeRepository, "Chicken Biryani");
            RecipeEntity muttonBiryani = seedRecipe(recipeRepository, "Mutton Biryani");

            if (recipeIngredientRepository.findByRecipe_IdOrderByIdAsc(chickenBiryani.getId()).isEmpty()) {
                seedRecipeIngredient(recipeIngredientRepository, chickenBiryani, ingredients, "Chicken", new BigDecimal("0.250"), StockUnit.KG);
                seedRecipeIngredient(recipeIngredientRepository, chickenBiryani, ingredients, "Rice", new BigDecimal("0.150"), StockUnit.KG);
                seedRecipeIngredient(recipeIngredientRepository, chickenBiryani, ingredients, "Onion", new BigDecimal("0.050"), StockUnit.KG);
                seedRecipeIngredient(recipeIngredientRepository, chickenBiryani, ingredients, "Tomato", new BigDecimal("0.050"), StockUnit.KG);
                seedRecipeIngredient(recipeIngredientRepository, chickenBiryani, ingredients, "Cooking Oil", new BigDecimal("0.020"), StockUnit.L);
            }

            if (recipeIngredientRepository.findByRecipe_IdOrderByIdAsc(muttonBiryani.getId()).isEmpty()) {
                seedRecipeIngredient(recipeIngredientRepository, muttonBiryani, ingredients, "Mutton", new BigDecimal("0.250"), StockUnit.KG);
                seedRecipeIngredient(recipeIngredientRepository, muttonBiryani, ingredients, "Rice", new BigDecimal("0.150"), StockUnit.KG);
                seedRecipeIngredient(recipeIngredientRepository, muttonBiryani, ingredients, "Onion", new BigDecimal("0.050"), StockUnit.KG);
                seedRecipeIngredient(recipeIngredientRepository, muttonBiryani, ingredients, "Tomato", new BigDecimal("0.050"), StockUnit.KG);
                seedRecipeIngredient(recipeIngredientRepository, muttonBiryani, ingredients, "Cooking Oil", new BigDecimal("0.020"), StockUnit.L);
            }

            if (stockTransactionRepository.findAll().isEmpty()) {
                UserAccountEntity storeKeeper = userAccountRepository.findByUsernameIgnoreCase("storekeeper").orElseThrow();
                seedStock(stockTransactionRepository, property, findIngredient(ingredients, "Chicken"), storeKeeper, new BigDecimal("40"), OffsetDateTime.now(clock).minusDays(2), clock);
                seedStock(stockTransactionRepository, property, findIngredient(ingredients, "Mutton"), storeKeeper, new BigDecimal("30"), OffsetDateTime.now(clock).minusDays(2), clock);
                seedStock(stockTransactionRepository, property, findIngredient(ingredients, "Rice"), storeKeeper, new BigDecimal("120"), OffsetDateTime.now(clock).minusDays(2), clock);
                seedStock(stockTransactionRepository, property, findIngredient(ingredients, "Onion"), storeKeeper, new BigDecimal("35"), OffsetDateTime.now(clock).minusDays(2), clock);
                seedStock(stockTransactionRepository, property, findIngredient(ingredients, "Tomato"), storeKeeper, new BigDecimal("35"), OffsetDateTime.now(clock).minusDays(2), clock);
                seedStock(stockTransactionRepository, property, findIngredient(ingredients, "Cooking Oil"), storeKeeper, new BigDecimal("30"), OffsetDateTime.now(clock).minusDays(2), clock);
            }
        };
    }

    private void seedUser(UserAccountRepository repository, PasswordEncoder encoder, String username, String displayName, UserRole role, String password) {
        repository.findByUsernameIgnoreCase(username).ifPresentOrElse(user -> {
            user.setDisplayName(displayName);
            user.setRole(role);
            user.setActive(true);
            user.setPasswordHash(encoder.encode(password));
            repository.save(user);
        }, () -> {
            UserAccountEntity user = new UserAccountEntity();
            user.setUsername(username);
            user.setDisplayName(displayName);
            user.setRole(role);
            user.setActive(true);
            user.setPasswordHash(encoder.encode(password));
            repository.save(user);
        });
    }

    private IngredientEntity seedIngredient(IngredientRepository repository, String name, String category, StockUnit unit, BigDecimal parLevel, BigDecimal reorderLevel) {
        return repository.findAll().stream().filter(ingredient -> ingredient.getName().equalsIgnoreCase(name)).findFirst().map(existing -> {
            existing.setCategory(category);
            existing.setBaseUnit(unit);
            existing.setParLevel(parLevel);
            existing.setReorderLevel(reorderLevel);
            existing.setActive(true);
            return repository.save(existing);
        }).orElseGet(() -> {
            IngredientEntity ingredient = new IngredientEntity();
            ingredient.setName(name);
            ingredient.setCategory(category);
            ingredient.setBaseUnit(unit);
            ingredient.setParLevel(parLevel);
            ingredient.setReorderLevel(reorderLevel);
            ingredient.setActive(true);
            return repository.save(ingredient);
        });
    }

    private RecipeEntity seedRecipe(RecipeRepository repository, String name) {
        return repository.findAll().stream().filter(recipe -> recipe.getName().equalsIgnoreCase(name)).findFirst().map(existing -> {
            existing.setActive(true);
            return repository.save(existing);
        }).orElseGet(() -> {
            RecipeEntity recipe = new RecipeEntity();
            recipe.setName(name);
            recipe.setActive(true);
            return repository.save(recipe);
        });
    }

    private void seedRecipeIngredient(RecipeIngredientRepository repository, RecipeEntity recipe, List<IngredientEntity> ingredients, String ingredientName, BigDecimal quantity, StockUnit unit) {
        IngredientEntity ingredient = findIngredient(ingredients, ingredientName);
        boolean exists = repository.findByRecipe_IdOrderByIdAsc(recipe.getId()).stream().anyMatch(item -> item.getIngredient().getId().equals(ingredient.getId()));
        if (exists) {
            return;
        }
        RecipeIngredientEntity item = new RecipeIngredientEntity();
        item.setRecipe(recipe);
        item.setIngredient(ingredient);
        item.setQuantity(quantity);
        item.setUnit(unit);
        repository.save(item);
    }

    private IngredientEntity findIngredient(List<IngredientEntity> ingredients, String name) {
        return ingredients.stream().filter(ingredient -> ingredient.getName().equalsIgnoreCase(name)).findFirst().orElseThrow();
    }

    private void seedStock(StockTransactionRepository repository, PropertyEntity property, IngredientEntity ingredient, UserAccountEntity user, BigDecimal quantity, OffsetDateTime occurredAt, Clock clock) {
        StockTransactionEntity transaction = new StockTransactionEntity();
        transaction.setProperty(property);
        transaction.setIngredient(ingredient);
        transaction.setCreatedBy(user);
        transaction.setTransactionType(StockTransactionType.RECEIVE);
        transaction.setQuantity(quantity);
        transaction.setUnit(ingredient.getBaseUnit());
        transaction.setBaseQuantity(quantity);
        transaction.setSignedBaseQuantity(quantity);
        transaction.setReferenceType("Opening Balance");
        transaction.setReferenceNumber("OPEN-001");
        transaction.setNote("Phase 1 opening stock");
        transaction.setOccurredAt(occurredAt);
        transaction.setCreatedAt(OffsetDateTime.now(clock));
        repository.save(transaction);
    }
}