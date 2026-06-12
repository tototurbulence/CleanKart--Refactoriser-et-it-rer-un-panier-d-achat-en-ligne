// ============================================================
// VERSION 2 — Patrons de Conception : Strategy + Observer
// CleanKart — Itération 2
// ============================================================
// NOUVEAUX PATRONS vs V1 :
//  ✅ Strategy Pattern  → calcul de remise interchangeable
//  ✅ Observer Pattern  → notification des baisses de prix
//  ✅ Séparation stricte des responsabilités
// ============================================================

// ════════════════════════════════════════════════════════════
// STRATEGY PATTERN — Calcul de remise
// Permet de changer l'algorithme de remise à la volée
// sans modifier le code du panier
// ════════════════════════════════════════════════════════════

class DiscountStrategy {
  /**
   * @param {number} total
   * @returns {{ rate: number, label: string, amount: number }}
   */
  calculate(total) {
    throw new Error("calculate() doit être implémentée par la sous-classe.");
  }
}

// ── Stratégie : Remise par palier (comportement V1) ──────────
class TieredDiscountStrategy extends DiscountStrategy {
  calculate(total) {
    let rate;
    if      (total > 100) rate = 0.20;
    else if (total > 50)  rate = 0.10;
    else                  rate = 0.05;

    return { rate, label: `Remise palier (${(rate * 100).toFixed(0)}%)`, amount: total * rate };
  }
}

// ── Stratégie : Remise fixe (ex : code promo) ───────────────
class FixedDiscountStrategy extends DiscountStrategy {
  #amount;
  constructor(amount) {
    super();
    this.#amount = amount;
  }
  calculate(total) {
    const amount = Math.min(this.#amount, total); // ne dépasse pas le total
    return { rate: amount / total, label: `Remise fixe (−${amount.toFixed(2)} TND)`, amount };
  }
}

// ── Stratégie : Pas de remise ────────────────────────────────
class NoDiscountStrategy extends DiscountStrategy {
  calculate(total) {
    return { rate: 0, label: "Aucune remise", amount: 0 };
  }
}

// ════════════════════════════════════════════════════════════
// OBSERVER PATTERN — Notifications de prix
// Les abonnés sont notifiés automatiquement lors
// d'une baisse de prix sur un article existant
// ════════════════════════════════════════════════════════════

class PriceEventEmitter {
  #observers = new Map(); // Map<eventName, Set<callback>>

  subscribe(event, callback) {
    if (!this.#observers.has(event)) {
      this.#observers.set(event, new Set());
    }
    this.#observers.get(event).add(callback);
    return () => this.unsubscribe(event, callback); // retourne unsubscribe
  }

  unsubscribe(event, callback) {
    this.#observers.get(event)?.delete(callback);
  }

  emit(event, data) {
    this.#observers.get(event)?.forEach(cb => cb(data));
  }
}

// ── Observateurs concrets ────────────────────────────────────
const EmailNotifier = {
  onPriceDown({ name, oldPrice, newPrice }) {
    const saving = (oldPrice - newPrice).toFixed(2);
    console.log(`📧 [EMAIL] Alerte prix : "${name}" est passé de ${oldPrice.toFixed(2)} → ${newPrice.toFixed(2)} TND (économie : ${saving} TND)`);
  },
};

const PushNotifier = {
  onPriceDown({ name, oldPrice, newPrice }) {
    console.log(`🔔 [PUSH]  Prix réduit sur "${name}" ! Nouveau prix : ${newPrice.toFixed(2)} TND`);
  },
};

// ════════════════════════════════════════════════════════════
// CART — Intégration des deux patrons
// ════════════════════════════════════════════════════════════

class ShoppingCart {
  #items            = [];
  #discountStrategy = new TieredDiscountStrategy(); // Strategy par défaut
  #emitter          = new PriceEventEmitter();

  // ── Abonnement aux notifications de prix ─────────────────
  onPriceDown(callback) {
    return this.#emitter.subscribe("price:down", callback);
  }

  // ── Changer la stratégie de remise (Strategy Pattern) ────
  setDiscountStrategy(strategy) {
    if (!(strategy instanceof DiscountStrategy)) {
      throw new TypeError("La stratégie doit étendre DiscountStrategy.");
    }
    this.#discountStrategy = strategy;
    console.log(`🎯 Stratégie de remise changée : ${strategy.constructor.name}`);
  }

  // ── Ajouter un article ────────────────────────────────────
  addItem(name, quantity, price) {
    this.#validate(name, quantity, price);

    const existing = this.#find(name);
    if (existing) {
      // Observer : détecter une baisse de prix
      if (price < existing.price) {
        this.#emitter.emit("price:down", {
          name,
          oldPrice: existing.price,
          newPrice: price,
        });
        existing.price = price; // mise à jour du prix
      }
      existing.quantity += quantity;
      console.log(`🔄 Mis à jour : ${name} → x${existing.quantity}`);
    } else {
      this.#items.push({ name, quantity, price });
      console.log(`✅ Ajouté : ${name} (x${quantity}) — ${(price * quantity).toFixed(2)} TND`);
    }
    return this;
  }

  // ── Supprimer un article ──────────────────────────────────
  removeItem(name) {
    const idx = this.#findIndex(name);
    if (idx === -1) { console.warn(`⚠️  Introuvable : "${name}"`); return this; }
    this.#items.splice(idx, 1);
    console.log(`🗑️  Supprimé : ${name}`);
    return this;
  }

  // ── Vider le panier ───────────────────────────────────────
  clear() {
    this.#items = [];
    console.log("🧹 Panier vidé.");
    return this;
  }

  // ── Afficher le panier ────────────────────────────────────
  view() {
    if (this.#items.length === 0) { console.log("🛒 Panier vide."); return this; }

    const subtotal = this.#calculateSubtotal();
    const { label, amount } = this.#discountStrategy.calculate(subtotal);
    const total = subtotal - amount;

    console.log("\n┌────────────────────────────────────────┐");
    console.log("│            🛒  CLEANKART V2            │");
    console.log("├────────────────────────────────────────┤");

    this.#items.forEach(({ name, quantity, price }) => {
      const line = (price * quantity).toFixed(2);
      console.log(`│ ${name.padEnd(22)} x${String(quantity).padStart(2)} ${String(line).padStart(9)} TND │`);
    });

    console.log("├────────────────────────────────────────┤");
    console.log(`│ Sous-total       ${String(subtotal.toFixed(2)).padStart(16)} TND │`);
    console.log(`│ ${label.padEnd(18)}  ${String("−"+amount.toFixed(2)).padStart(14)} TND │`);
    console.log(`│ TOTAL            ${String(total.toFixed(2)).padStart(16)} TND │`);
    console.log("└────────────────────────────────────────┘\n");
    return this;
  }

  // ── Méthodes privées ──────────────────────────────────────
  #find(name)      { return this.#items.find(i => i.name === name); }
  #findIndex(name) { return this.#items.findIndex(i => i.name === name); }
  #calculateSubtotal() {
    return this.#items.reduce((sum, { quantity, price }) => sum + quantity * price, 0);
  }
  #validate(name, quantity, price) {
    if (typeof name !== "string" || !name.trim()) throw new TypeError("Nom invalide.");
    if (!Number.isInteger(quantity) || quantity <= 0) throw new RangeError("Quantité invalide.");
    if (typeof price !== "number" || price <= 0)      throw new RangeError("Prix invalide.");
  }
}

// ── Démonstration ────────────────────────────────────────────
console.log("=== V2 — Strategy + Observer Patterns ===\n");

const cart = new ShoppingCart();

// Abonnement aux notifications (Observer)
cart.onPriceDown(EmailNotifier.onPriceDown);
cart.onPriceDown(PushNotifier.onPriceDown);

// Ajouts initiaux
cart.addItem("Laptop",   1, 899.99)
    .addItem("Mouse",    2,  29.99)
    .addItem("Keyboard", 1,  79.99)
    .view();

// Test Observer : baisse de prix sur Laptop
console.log("--- Mise à jour : baisse de prix Laptop ---");
cart.addItem("Laptop", 1, 799.99); // déclenche les notifications

// Changer de stratégie (Strategy Pattern)
console.log("\n--- Changement de stratégie : remise fixe 50 TND ---");
cart.setDiscountStrategy(new FixedDiscountStrategy(50));
cart.view();

console.log("--- Changement de stratégie : aucune remise ---");
cart.setDiscountStrategy(new NoDiscountStrategy());
cart.view();
