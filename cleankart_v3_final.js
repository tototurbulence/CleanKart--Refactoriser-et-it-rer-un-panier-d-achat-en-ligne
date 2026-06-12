// ============================================================
// VERSION 3 — FINALE : Strategy + Observer + Builder
// CleanKart — Itération 3 (version production)
// ============================================================
// NOUVEAUTÉS vs V2 :
//  ✅ Builder Pattern → construction flexible des produits
//  ✅ Méthodes fluides (chaînage) sur le Builder
//  ✅ Produits immuables (Object.freeze)
//  ✅ Code complet, propre, maintenable
// ============================================================

// ════════════════════════════════════════════════════════════
// BUILDER PATTERN — Construction flexible de produits
// Permet de créer des objets Product complexes étape par étape
// sans constructeur surchargé
// ════════════════════════════════════════════════════════════

class ProductBuilder {
  #name     = null;
  #price    = null;
  #category = "Général";
  #sku      = null;
  #taxRate  = 0.19; // TVA Tunisie 19%
  #stock    = Infinity;

  setName(name) {
    if (typeof name !== "string" || !name.trim()) throw new TypeError("Nom invalide.");
    this.#name = name.trim();
    return this;
  }

  setPrice(price) {
    if (typeof price !== "number" || price <= 0) throw new RangeError("Prix invalide.");
    this.#price = price;
    return this;
  }

  setCategory(category) { this.#category = category; return this; }

  setSku(sku)            { this.#sku = sku;           return this; }

  setTaxRate(rate) {
    if (rate < 0 || rate > 1) throw new RangeError("Taux TVA entre 0 et 1.");
    this.#taxRate = rate;
    return this;
  }

  setStock(stock) {
    if (!Number.isInteger(stock) || stock < 0) throw new RangeError("Stock invalide.");
    this.#stock = stock;
    return this;
  }

  build() {
    if (!this.#name)  throw new Error("Le nom du produit est requis.");
    if (!this.#price) throw new Error("Le prix du produit est requis.");

    // Produit immuable (Object.freeze)
    return Object.freeze({
      name:      this.#name,
      price:     this.#price,
      category:  this.#category,
      sku:       this.#sku ?? `SKU-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      taxRate:   this.#taxRate,
      stock:     this.#stock,
      priceHT:   +(this.#price / (1 + this.#taxRate)).toFixed(3),
      priceTTC:  this.#price,
    });
  }
}

// ════════════════════════════════════════════════════════════
// STRATEGY PATTERN — Calcul de remise
// ════════════════════════════════════════════════════════════

class DiscountStrategy {
  calculate(total) { throw new Error("calculate() non implémentée."); }
}

class TieredDiscountStrategy extends DiscountStrategy {
  calculate(total) {
    const rate = total > 100 ? 0.20 : total > 50 ? 0.10 : 0.05;
    return { rate, label: `Remise palier (${(rate*100).toFixed(0)}%)`, amount: total * rate };
  }
}

class FixedDiscountStrategy extends DiscountStrategy {
  #amount;
  constructor(amount) { super(); this.#amount = amount; }
  calculate(total) {
    const amount = Math.min(this.#amount, total);
    return { rate: amount/total, label: `Code promo (−${amount.toFixed(2)} TND)`, amount };
  }
}

class PercentDiscountStrategy extends DiscountStrategy {
  #rate;
  constructor(percent) { super(); this.#rate = percent / 100; }
  calculate(total) {
    return { rate: this.#rate, label: `Remise (${(this.#rate*100).toFixed(0)}%)`, amount: total * this.#rate };
  }
}

class NoDiscountStrategy extends DiscountStrategy {
  calculate() { return { rate: 0, label: "Aucune remise", amount: 0 }; }
}

// ════════════════════════════════════════════════════════════
// OBSERVER PATTERN — Événements du panier
// ════════════════════════════════════════════════════════════

class CartEventEmitter {
  #listeners = new Map();

  on(event, cb) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set());
    this.#listeners.get(event).add(cb);
    return () => this.off(event, cb); // retourne une fonction de désabonnement
  }

  off(event, cb) { this.#listeners.get(event)?.delete(cb); }

  emit(event, data) { this.#listeners.get(event)?.forEach(cb => cb(data)); }
}

// ── Observateurs concrets ────────────────────────────────────
const Notifiers = {
  email: {
    onPriceDown: ({ name, oldPrice, newPrice }) =>
      console.log(`📧 [EMAIL] "${name}" : ${oldPrice.toFixed(2)} → ${newPrice.toFixed(2)} TND (−${(oldPrice-newPrice).toFixed(2)} TND)`),
    onItemAdded: ({ name, quantity }) =>
      console.log(`📧 [EMAIL] Confirmé : ${name} x${quantity} ajouté au panier.`),
  },
  push: {
    onPriceDown: ({ name, newPrice }) =>
      console.log(`🔔 [PUSH]  Prix réduit sur "${name}" → ${newPrice.toFixed(2)} TND !`),
  },
  logger: {
    onAny: (event, data) =>
      console.log(`📋 [LOG]   Événement "${event}" :`, JSON.stringify(data)),
  },
};

// ════════════════════════════════════════════════════════════
// SHOPPING CART — Orchestration des 3 patrons
// ════════════════════════════════════════════════════════════

class ShoppingCart {
  #items            = [];
  #discountStrategy = new TieredDiscountStrategy();
  #emitter          = new CartEventEmitter();

  // ── Abonnements (Observer) ───────────────────────────────
  on(event, cb)  { return this.#emitter.on(event, cb); }

  // ── Stratégie de remise (Strategy) ───────────────────────
  setDiscountStrategy(strategy) {
    if (!(strategy instanceof DiscountStrategy))
      throw new TypeError("Doit être une DiscountStrategy.");
    this.#discountStrategy = strategy;
    console.log(`🎯 Stratégie : ${strategy.constructor.name}`);
    return this;
  }

  // ── Ajouter un produit (issu du Builder) ─────────────────
  addProduct(product, quantity = 1) {
    if (!product?.name || !product?.price) throw new TypeError("Produit invalide.");
    if (!Number.isInteger(quantity) || quantity <= 0) throw new RangeError("Quantité invalide.");
    if (product.stock < quantity) {
      console.warn(`⚠️  Stock insuffisant pour "${product.name}" (stock: ${product.stock})`);
      return this;
    }

    const existing = this.#find(product.name);
    if (existing) {
      if (product.price < existing.price) {
        this.#emitter.emit("price:down", { name: product.name, oldPrice: existing.price, newPrice: product.price });
        existing.price = product.price;
      }
      existing.quantity += quantity;
      console.log(`🔄 Mis à jour : ${product.name} → x${existing.quantity}`);
    } else {
      this.#items.push({ ...product, quantity });
      this.#emitter.emit("item:added", { name: product.name, quantity });
      console.log(`✅ Ajouté : ${product.name} (x${quantity}) — ${(product.price * quantity).toFixed(2)} TND`);
    }
    return this;
  }

  // ── Supprimer ─────────────────────────────────────────────
  removeItem(name) {
    const idx = this.#items.findIndex(i => i.name === name);
    if (idx === -1) { console.warn(`⚠️  Introuvable : "${name}"`); return this; }
    this.#items.splice(idx, 1);
    this.#emitter.emit("item:removed", { name });
    console.log(`🗑️  Supprimé : ${name}`);
    return this;
  }

  // ── Vider ─────────────────────────────────────────────────
  clear() {
    this.#items = [];
    this.#emitter.emit("cart:cleared", {});
    console.log("🧹 Panier vidé.");
    return this;
  }

  // ── Afficher ──────────────────────────────────────────────
  view() {
    if (!this.#items.length) { console.log("🛒 Panier vide."); return this; }

    const subtotal = this.#subtotal();
    const { label, amount } = this.#discountStrategy.calculate(subtotal);
    const total = +(subtotal - amount).toFixed(2);

    console.log("\n╔══════════════════════════════════════════╗");
    console.log("║          🛒  CLEANKART — V3 FINAL       ║");
    console.log("╠══════════════════╤════════╤═════════════╣");
    console.log("║ Produit          │   Qté  │    Sous-total║");
    console.log("╠══════════════════╪════════╪═════════════╣");

    this.#items.forEach(({ name, quantity, price, category }) => {
      const sub = (price * quantity).toFixed(2);
      console.log(`║ ${name.padEnd(16)} │  x${String(quantity).padStart(3)} │ ${String(sub+" TND").padStart(11)} ║`);
    });

    console.log("╠══════════════════════════════════════════╣");
    console.log(`║ Sous-total       ${String(subtotal.toFixed(2)+" TND").padStart(23)} ║`);
    console.log(`║ ${label.padEnd(18)}${String("−"+amount.toFixed(2)+" TND").padStart(23)} ║`);
    console.log(`║ ── TOTAL ──      ${String(total.toFixed(2)+" TND").padStart(23)} ║`);
    console.log("╚══════════════════════════════════════════╝\n");
    return this;
  }

  // ── Résumé JSON (pour API/tests) ─────────────────────────
  toJSON() {
    const subtotal = this.#subtotal();
    const { amount } = this.#discountStrategy.calculate(subtotal);
    return {
      items: this.#items.map(({ name, quantity, price }) => ({ name, quantity, price })),
      subtotal: +subtotal.toFixed(2),
      discount: +amount.toFixed(2),
      total: +(subtotal - amount).toFixed(2),
      count: this.#items.reduce((s, i) => s + i.quantity, 0),
    };
  }

  #find(name)   { return this.#items.find(i => i.name === name); }
  #subtotal()   { return this.#items.reduce((s, i) => s + i.quantity * i.price, 0); }
}

// ════════════════════════════════════════════════════════════
// DÉMONSTRATION COMPLÈTE
// ════════════════════════════════════════════════════════════
console.log("=== V3 FINALE — Strategy + Observer + Builder ===\n");

// ── 1. Builder : construction de produits complexes ──────────
const laptop = new ProductBuilder()
  .setName("Laptop Pro 15")
  .setPrice(2499.99)
  .setCategory("Informatique")
  .setSku("LPT-001")
  .setStock(5)
  .build();

const mouse = new ProductBuilder()
  .setName("Souris Ergonomique")
  .setPrice(89.99)
  .setCategory("Accessoires")
  .setSku("MOU-007")
  .setStock(20)
  .build();

const keyboard = new ProductBuilder()
  .setName("Clavier Mécanique")
  .setPrice(199.99)
  .setCategory("Accessoires")
  .setStock(10)
  .build();

console.log("📦 Produits créés via Builder :");
console.log(`   ${laptop.name} — HT: ${laptop.priceHT} TND / TTC: ${laptop.priceTTC} TND (SKU: ${laptop.sku})`);
console.log(`   ${mouse.name} — SKU: ${mouse.sku}`);
console.log(`   ${keyboard.name} — SKU: ${keyboard.sku}\n`);

// ── 2. Panier + Observer ─────────────────────────────────────
const cart = new ShoppingCart();

// Abonnements aux événements
cart.on("price:down", Notifiers.email.onPriceDown);
cart.on("price:down", Notifiers.push.onPriceDown);
cart.on("item:added", Notifiers.email.onItemAdded);

// ── 3. Ajouts ────────────────────────────────────────────────
cart.addProduct(laptop,   1)
    .addProduct(mouse,    2)
    .addProduct(keyboard, 1)
    .view();

// ── 4. Test Observer : baisse de prix ────────────────────────
console.log("--- Mise à jour : baisse de prix Laptop ---");
const laptopPromo = new ProductBuilder()
  .setName("Laptop Pro 15")
  .setPrice(2199.99)    // prix réduit → déclenche Observer
  .setCategory("Informatique")
  .setSku("LPT-001")
  .setStock(5)
  .build();

cart.addProduct(laptopPromo, 1).view();

// ── 5. Test Strategy : changer la remise ─────────────────────
console.log("--- Code promo : remise fixe 150 TND ---");
cart.setDiscountStrategy(new FixedDiscountStrategy(150)).view();

console.log("--- Promotion : remise 15% ---");
cart.setDiscountStrategy(new PercentDiscountStrategy(15)).view();

// ── 6. Export JSON ───────────────────────────────────────────
console.log("--- Export JSON du panier ---");
console.log(JSON.stringify(cart.toJSON(), null, 2));
