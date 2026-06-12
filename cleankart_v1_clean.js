// ============================================================
// VERSION 1 — Refactorisation : Code Propre
// CleanKart — Itération 1
// ============================================================
// CHANGEMENTS vs V0 :
//  ✅ [1] Variables encapsulées dans un objet cartStore
//  ✅ [2] Noms expressifs : items, name, quantity, price
//  ✅ [3] Calcul dupliqué → méthode extracte calculateTotal()
//  ✅ [4] Méthodes longues décomposées en responsabilités uniques
//  ✅ [5] Validation des entrées ajoutée
//  ✅ [6] Calcul remise séparé dans applyDiscount()
//  ✅ [7] Code mort supprimé (calculateTotal2, clearAll inutile)
//  ✅ [8] Magic numbers → constantes nommées
//  ✅ [9] Modules séparés par responsabilité
//  ✅ [10] Gestion d'erreurs basique ajoutée
// ============================================================

// ── Constantes (plus de magic numbers) ──────────────────────
const DISCOUNT = {
  HIGH_THRESHOLD:   100,
  MEDIUM_THRESHOLD:  50,
  HIGH_RATE:        0.20,
  MEDIUM_RATE:      0.10,
  LOW_RATE:         0.05,
};

// ── Store encapsulé (plus de variables globales) ─────────────
const cartStore = {
  items: [],

  findItem(name) {
    return this.items.find(item => item.name === name);
  },

  findIndex(name) {
    return this.items.findIndex(item => item.name === name);
  },
};

// ── Validation ───────────────────────────────────────────────
function validateItem(name, quantity, price) {
  if (typeof name !== "string" || name.trim() === "") {
    throw new TypeError("Le nom doit être une chaîne non vide.");
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new RangeError("La quantité doit être un entier positif.");
  }
  if (typeof price !== "number" || price <= 0) {
    throw new RangeError("Le prix doit être un nombre positif.");
  }
}

// ── Calcul du total (extrait — plus de duplication) ──────────
function calculateTotal() {
  return cartStore.items.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0
  );
}

// ── Calcul de la remise (séparé de l'affichage) ──────────────
function calculateDiscount(total) {
  if (total > DISCOUNT.HIGH_THRESHOLD)   return total * DISCOUNT.HIGH_RATE;
  if (total > DISCOUNT.MEDIUM_THRESHOLD) return total * DISCOUNT.MEDIUM_RATE;
  return total * DISCOUNT.LOW_RATE;
}

// ── Ajouter un article ───────────────────────────────────────
function addItem(name, quantity, price) {
  validateItem(name, quantity, price);

  const existing = cartStore.findItem(name);
  if (existing) {
    existing.quantity += quantity;
    console.log(`🔄 Mis à jour : ${name} → x${existing.quantity}`);
  } else {
    cartStore.items.push({ name, quantity, price });
    console.log(`✅ Ajouté : ${name} (x${quantity}) — ${(price * quantity).toFixed(2)} TND`);
  }
}

// ── Supprimer un article ─────────────────────────────────────
function removeItem(name) {
  const index = cartStore.findIndex(name);
  if (index === -1) {
    console.warn(`⚠️  Article introuvable : "${name}"`);
    return;
  }
  cartStore.items.splice(index, 1);
  console.log(`🗑️  Supprimé : ${name}`);
}

// ── Vider le panier ──────────────────────────────────────────
function clearCart() {
  cartStore.items = [];
  console.log("🧹 Panier vidé.");
}

// ── Afficher le panier ───────────────────────────────────────
function viewCart() {
  if (cartStore.items.length === 0) {
    console.log("🛒 Le panier est vide.");
    return;
  }

  const total    = calculateTotal();
  const discount = calculateDiscount(total);
  const finalPrice = total - discount;

  console.log("\n┌──────────────────────────────────────┐");
  console.log("│           🛒  CLEANKART              │");
  console.log("├──────────────────────────────────────┤");

  cartStore.items.forEach(({ name, quantity, price }) => {
    const subtotal = (price * quantity).toFixed(2);
    console.log(`│ ${name.padEnd(20)} x${String(quantity).padStart(2)}  ${String(subtotal).padStart(8)} TND │`);
  });

  console.log("├──────────────────────────────────────┤");
  console.log(`│ Sous-total    ${String(total.toFixed(2)).padStart(17)} TND │`);
  console.log(`│ Remise (${(calculateDiscount(total)/total*100).toFixed(0)}%)  ${String('-'+discount.toFixed(2)).padStart(17)} TND │`);
  console.log(`│ TOTAL         ${String(finalPrice.toFixed(2)).padStart(17)} TND │`);
  console.log("└──────────────────────────────────────┘\n");
}

// ── Démonstration ────────────────────────────────────────────
console.log("=== V1 — Code Propre (Refactorisation) ===\n");

addItem("Laptop",   1, 899.99);
addItem("Mouse",    2,  29.99);
addItem("Keyboard", 1,  79.99);
viewCart();

removeItem("Mouse");
viewCart();

addItem("Laptop", 1, 899.99); // test mise à jour quantité
viewCart();
