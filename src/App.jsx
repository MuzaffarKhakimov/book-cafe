
import { useState, useEffect } from "react";
import {
  ShoppingBag, Plus, Minus, Search,
  BookOpen, Coffee, Utensils, X
} from "lucide-react";
import "./App.css";
import { db, auth } from "./firebase/config";
import Admin from "./pages/Admin";

import { signInAnonymously, onAuthStateChanged } from "firebase/auth";

import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  onSnapshot,
  setDoc
} from "firebase/firestore";



async function uploadInitialProducts() {
  const initialProducts = [
    {
      id: 1,
      name: "Manti",
      category: "Taomlar",
      price: 25000,
      image: "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600",
      description: "Mazali milliy taom"
    },
    {
      id: 2,
      name: "Tiftel sho'rva",
      category: "Taomlar",
      price: 25000,
      image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=600",
      description: "Issiq va mazali sho'rva"
    },
    {
      id: 3,
      name: "Kartoshka fri",
      category: "Yengil taomlar",
      price: 18000,
      image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
      description: "Qarsildoq kartoshka"
    },
    {
      id: 4,
      name: "Cappuccino",
      category: "Ichimliklar",
      price: 18000,
      image: "https://images.unsplash.com/photo-1534778101976-62847782c213?w=600",
      description: "Xushbo'y qahva"
    },
    {
      id: 5,
      name: "Limon choy",
      category: "Ichimliklar",
      price: 12000,
      image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600",
      description: "Limonli issiq choy"
    },
    {
      id: 6,
      name: "Shokoladli desert",
      category: "Desertlar",
      price: 22000,
      image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
      description: "Shirin desert"
    }
  ];

  for (const product of initialProducts) {
    await setDoc(
      doc(db, "products", String(product.id)),
      product
    );
  }

  console.log("6 ta mahsulot Firebase'ga yuklandi!");
}

function App() {
  const [lastOrderId, setLastOrderId] = useState(() => {
    return localStorage.getItem("bookCafeLastOrderId");
  });
  const [products, setProducts] = useState([]);
  const [orderStatus, setOrderStatus] = useState("");
  const [category, setCategory] = useState("Barchasi");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [sending, setSending] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(() => {
    return Boolean(localStorage.getItem("bookCafeLastOrderId"));
  });
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setAuthReady(true);
        return;
      }

      try {
        const result = await signInAnonymously(auth);
        setUser(result.user);
      } catch (error) {
        console.error("Firebase login xatosi:", error);
        setErrorMessage("Tizimga ulanishda xatolik yuz berdi.");
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const categories = [
    "Barchasi",
    "Taomlar",
    "Yengil taomlar",
    "Ichimliklar",
    "Desertlar"
  ];

  const addToCart = (product) => {
    setCart((oldCart) => {
      const found = oldCart.find(item => item.id === product.id);

      if (found) {
        return oldCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...oldCart, { ...product, quantity: 1 }];
    });
  };

  const changeQuantity = (id, amount) => {
    setCart(oldCart =>
      oldCart
        .map(item =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  };

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );


  const sendOrder = async () => {
    if (!user || !authReady || cart.length === 0 || !tableNumber) {
      return;
    }

    setSending(true);
    setErrorMessage("");
    setOrderSuccess(false);

    try {
      const orderData = {
        userId: user.uid,
        tableNumber: String(tableNumber),
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        })),
        total: total,
        status: "new",
        createdAt: serverTimestamp()
      };

      const orderRef = await addDoc(
        collection(db, "orders"),
        orderData
      );

      setLastOrderId(orderRef.id);
      localStorage.setItem("bookCafeLastOrderId", orderRef.id);
      setOrderStatus("new");

      setCart([]);
      setShowCart(false);
      setOrderSuccess(true);

    } catch (error) {
      console.error("Buyurtma yuborishda xato:", error);
      setErrorMessage("Buyurtma yuborilmadi. Qayta urinib ko'ring.");
    } finally {
      setSending(false);
    }
  };


  const filteredProducts = products.filter(product =>
    (category === "Barchasi" || product.category === category) &&
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  const tableNumber =
    new URLSearchParams(window.location.search).get("table");

  useEffect(() => {
    if (!lastOrderId) return;

    const orderRef = doc(db, "orders", lastOrderId);

    const unsubscribe = onSnapshot(
      orderRef,
      (snapshot) => {
        if (snapshot.exists()) {
          console.log("Firebase status:", snapshot.data().status);
          setOrderStatus(snapshot.data().status);
        }
      },
      (error) => {
        console.error("Status kuzatuv xatosi:", error);
      }
    );

    return () => unsubscribe();
  }, [lastOrderId]);
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        const productsData = snapshot.docs.map((item) => ({
          ...item.data(),
          id: item.data().id ?? item.id
        }));

        setProducts(productsData);
      },
      (error) => {
        console.error("Menyuni yuklashda xato:", error);
        setErrorMessage("Menyuni yuklashda xatolik yuz berdi.");
      }
    );

    return () => unsubscribe();
  }, []);
  if (window.location.pathname === "/admin") {
    return <Admin />;
  }
  return (
    <div className="app">
      <header className="navbar">
        <a href="#" className="logo">
          <span className="logo-icon"><BookOpen /></span>
          <span>Book <b>Cafe</b></span>
        </a>

        <div className="nav-right">
          <span className="table-number">
            Stol № {tableNumber || "—"}
          </span>

          <button
            className="cart-button"
            onClick={() => setShowCart(true)}
          >
            <ShoppingBag />
            <span>Savat</span>
            <b>{cart.reduce((s, i) => s + i.quantity, 0)}</b>
          </button>
        </div>
      </header>

      {orderSuccess && (
        <div className="order-status-box">
          <h3>Buyurtmangiz qabul qilindi!</h3>

          <p>
            Buyurtma raqami: {lastOrderId?.slice(-6)}
          </p>

          <div className="order-status-steps">
            <div className={["new", "accepted", "preparing", "ready"].includes(orderStatus) ? "active" : ""}>
              1. Yangi zakaz
            </div>

            <div className={["accepted", "preparing", "ready"].includes(orderStatus) ? "active" : ""}>
              2. Qabul qilindi
            </div>

            <div className={["preparing", "ready"].includes(orderStatus) ? "active" : ""}>
              3. Tayyorlanmoqda
            </div>

            <div className={orderStatus === "ready" ? "active" : ""}>
              4. Tayyor
            </div>
          </div>
        </div>
      )}

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">BOOK CAFE • WELCOME</span>
            <h1>Yaxshi ta'm,<br />yoqimli mutolaa.</h1>
            <p>
              Sevimli taomlaringizni tanlang va
              buyurtmangizni bizga yuboring.
            </p>
            <a href="#menu" className="hero-link">
              Menyuni ko'rish <span>↓</span>
            </a>
          </div>
          <div className="hero-decoration">
            <Coffee size={110} strokeWidth={1} />
            <BookOpen size={70} strokeWidth={1} />
          </div>
        </section>

        <section className="menu-section" id="menu">
          <div className="section-heading">
            <div>
              <span className="eyebrow">OUR MENU</span>
              <h2>Bizning menyu</h2>
            </div>
            <span className="menu-count">
              {filteredProducts.length} ta mahsulot
            </span>
          </div>

          <div className="search-box">
            <Search size={20} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Menyudan izlash..."
            />
          </div>

          <div className="categories">
            {categories.map(item => (
              <button
                key={item}
                className={category === item ? "active" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="products">
            {filteredProducts.map(product => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <img src={product.image} alt={product.name} />
                  <button
                    className="add-button"
                    onClick={() => addToCart(product)}
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <div className="product-info">
                  <span>{product.category}</span>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <strong>
                    {product.price.toLocaleString("uz-UZ")} so'm
                  </strong>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer>
        <BookOpen size={20} />
        <span>Book Cafe</span>
        <p>Yoqimli ishtaha!</p>
      </footer>

      {showCart && (
        <div className="modal-overlay" onClick={() => setShowCart(false)}>
          <div className="cart-modal" onClick={e => e.stopPropagation()}>
            <div className="cart-heading">
              <h2>Sizning savatingiz</h2>
              <button onClick={() => setShowCart(false)}>
                <X />
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="empty-cart">Savatingiz hozircha bo'sh.</p>
            ) : (
              <>
                {cart.map(item => (
                  <div className="cart-item" key={item.id}>
                    <div>
                      <h4>{item.name}</h4>
                      <span>{(item.price * item.quantity).toLocaleString("uz-UZ")} so'm</span>
                    </div>
                    <div className="quantity">
                      <button onClick={() => changeQuantity(item.id, -1)}>
                        <Minus size={15} />
                      </button>
                      {item.quantity}
                      <button onClick={() => changeQuantity(item.id, 1)}>
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                ))}
                <div className="cart-total">
                  <span>Jami:</span>
                  <strong>{total.toLocaleString("uz-UZ")} so'm</strong>
                </div>

                <button
                  className="checkout-button"
                  onClick={sendOrder}
                  disabled={!tableNumber || !authReady || !user || sending || cart.length === 0}
                >
                  {sending ? "Yuborilmoqda..." : "Buyurtma berish"}
                </button>

                {errorMessage && (
                  <p className="table-warning">{errorMessage}</p>
                )}

              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
