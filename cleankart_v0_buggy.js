// ============================================================
// VERSION 0 — Code volontairement défectueux
// CleanKart — Système de panier d'achat (avant refactorisation)
// ============================================================
// ANOMALIES INTENTIONNELLES :
//  [1] Variables globales non encapsulées
//  [2] Noms de variables non expressifs (c, p, q, i)
//  [3] Duplication de logique de calcul
//  [4] Méthodes longues avec responsabilités multiples
//  [5] Pas de validation des entrées
//  [6] Logique de remise mélangée avec affichage
//  [7] Code mort (fonctions inutilisées)
//  [8] Magic numbers (0.1, 0.2, 0.05)
//  [9] Couplage fort entre calcul, affichage et données
// [10] Pas de gestion d'erreurs
// ============================================================

var c = [];          // [1][2] variable globale, nom non expressif
var u = [];          // [1][2] liste utilisateurs, non utilisée [7]
var total2 = 0;      // [1] variable globale redondante

// [3][4][6][8] Fonction trop longue, calcul + affichage + remise mélangés
function add(n, q, p) {
  // [5] pas de validation
  var found = false;
  for (var i = 0; i < c.length; i++) {
    if (c[i].n == n) {   // [2] .n non expressif
      c[i].q += q;       // [2] .q non expressif
      found = true;
    }
  }
  if (!found) {
    c.push({ n: n, q: q, p: p });  // [2] tout non expressif
  }

  // [3][4] calcul du total dupliqué ici ET dans show()
  var t = 0;
  for (var i = 0; i < c.length; i++) {
    t += c[i].q * c[i].p;
  }
  total2 = t;
  console.log("added " + n);
}

// [4][6][8] Affichage mélangé avec calcul de remise et logique métier
function show() {
  console.log("cart:");
  var t = 0;                     // [3] calcul dupliqué
  for (var i = 0; i < c.length; i++) {
    var sub = c[i].q * c[i].p;  // [3] dupliqué
    t += sub;
    console.log(c[i].n + " x" + c[i].q + " = " + sub + " TND");
  }

  // [6][8] logique remise mélangée dans l'affichage
  var disc = 0;
  if (t > 100) {
    disc = t * 0.2;             // [8] magic number
  } else if (t > 50) {
    disc = t * 0.1;             // [8] magic number
  } else {
    disc = t * 0.05;            // [8] magic number
  }
  console.log("total: " + t);
  console.log("discount: " + disc);
  console.log("final: " + (t - disc));
}

// [5] pas de validation, [3] logique dupliquée
function remove(n) {
  for (var i = 0; i < c.length; i++) {
    if (c[i].n == n) {
      c.splice(i, 1);
    }
  }
}

// [7] fonction morte — jamais appelée
function calculateTotal2() {
  var x = 0;
  for (var k = 0; k < c.length; k++) {
    x = x + c[k].p * c[k].q;
  }
  return x;
}

// [7] fonction morte — jamais appelée  
function clearAll() {
  c = [];
  u = [];
  total2 = 0;
}

// ── Démonstration ────────────────────────────────────────────
console.log("=== V0 — Code défectueux ===\n");
add("Laptop",   1, 899.99);
add("Mouse",    2, 29.99);
add("Keyboard", 1, 79.99);
show();
remove("Mouse");
show();
