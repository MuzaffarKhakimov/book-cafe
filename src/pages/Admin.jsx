import { useState, useEffect, useRef } from "react";
import {
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "firebase/auth";

import {
    collection,
    query,
    orderBy,
    onSnapshot,
    doc,
    updateDoc,
    getDocs,
    setDoc,
    addDoc,
    deleteDoc
} from "firebase/firestore";

import { auth, db } from "../firebase/config";

const ADMIN_UID = "U2ftMLpkyKNGz5mHvzDpNfw5kqS2";

const uploadProducts = async () => {
    try {
        const existing = await getDocs(collection(db, "products"));

        if (!existing.empty) {
            alert("Mahsulotlar allaqachon yuklangan!");
            return;
        }

        const products = [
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

        for (const product of products) {
            await setDoc(
                doc(db, "products", String(product.id)),
                product
            );
        }

        alert("6 ta mahsulot muvaffaqiyatli yuklandi!");
    } catch (error) {
        console.error(error);
        alert("Xatolik yuz berdi. Console'ni tekshiring.");
    }
};

function Admin() {
    const [user, setUser] = useState(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [soundEnabled, setSoundEnabled] = useState(false);
    const [products, setProducts] = useState([]);
    const [showProductForm, setShowProductForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    const [productName, setProductName] = useState("");
    const [productCategory, setProductCategory] = useState("Taomlar");
    const [productPrice, setProductPrice] = useState("");
    const [productImage, setProductImage] = useState("");
    const [productDescription, setProductDescription] = useState("");

    const previousOrderIds = useRef(null);
    const audioContextRef = useRef(null);

    const playBeep = () => {
        const context = audioContextRef.current;
        if (!context) return;

        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = 880;

        gain.gain.setValueAtTime(0.15, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            context.currentTime + 0.35
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start();
        oscillator.stop(context.currentTime + 0.35);
    };

    const enableSound = async () => {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        if (!audioContextRef.current) {
            audioContextRef.current = new AudioContextClass();
        }

        await audioContextRef.current.resume();
        setSoundEnabled(true);
        playBeep();
    };

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });

        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        if (!user || user.uid !== ADMIN_UID) {
            setOrders([]);
            return;
        }

        const ordersQuery = query(
            collection(db, "orders"),
            orderBy("createdAt", "desc")
        );

        const unsubscribeOrders = onSnapshot(
            ordersQuery,
            (snapshot) => {
                const newOrders = snapshot.docs.map((item) => ({
                    id: item.id,
                    ...item.data()
                }));

                if (previousOrderIds.current !== null && soundEnabled) {
                    const hasNewOrder = newOrders.some(
                        (order) => !previousOrderIds.current.has(order.id)
                    );

                    if (hasNewOrder) {
                        playBeep();
                    }
                }

                previousOrderIds.current = new Set(
                    newOrders.map((order) => order.id)
                );

                setOrders(newOrders);
            },
            (error) => {
                console.error("Zakazlarni olishda xato:", error);
                setError("Zakazlarni yuklashda xatolik yuz berdi.");
            }
        );

        return () => unsubscribeOrders();
    }, [user, soundEnabled]);
    useEffect(() => {
        if (!user || user.uid !== ADMIN_UID) {
            setProducts([]);
            return;
        }

        const productsQuery = query(
            collection(db, "products"),
            orderBy("id", "asc")
        );

        const unsubscribe = onSnapshot(
            productsQuery,
            (snapshot) => {
                const productsData = snapshot.docs.map((item) => ({
                    ...item.data(),
                    id: item.id
                }));

                setProducts(productsData);
            },
            (error) => {
                console.error("Mahsulotlarni olishda xato:", error);
                setError("Mahsulotlarni yuklashda xatolik yuz berdi.");
            }
        );

        return () => unsubscribe();
    }, [user]);
    const saveProduct = async (e) => {
        e.preventDefault();

        const productData = {
            name: productName.trim(),
            category: productCategory,
            price: Number(productPrice),
            image: productImage.trim(),
            description: productDescription.trim()
        };

        if (!productData.name || productData.price <= 0) {
            setError("Mahsulot nomi va narxini to‘g‘ri kiriting!");
            return;
        }

        try {
            if (editingProduct) {
                await updateDoc(
                    doc(db, "products", String(editingProduct.id)),
                    productData
                );
            } else {
                const newId = Date.now();

                await setDoc(
                    doc(db, "products", String(newId)),
                    { ...productData, id: newId }
                );
            }

            setProductName("");
            setProductCategory("Taomlar");
            setProductPrice("");
            setProductImage("");
            setProductDescription("");
            setEditingProduct(null);
            setShowProductForm(false);
            setError("");
        } catch (error) {
            console.error("Mahsulotni saqlashda xato:", error);
            setError("Mahsulotni saqlashda xatolik yuz berdi.");
        }
    };

    const deleteProduct = async (productId) => {
        if (!window.confirm("Bu mahsulotni o‘chirmoqchimisiz?")) return;

        try {
            await deleteDoc(doc(db, "products", String(productId)));
        } catch (error) {
            console.error("Mahsulotni o‘chirishda xato:", error);
            setError("Mahsulotni o‘chirishda xatolik yuz berdi.");
        }
    };

    const editProduct = (product) => {
        setEditingProduct(product);
        setProductName(product.name);
        setProductCategory(product.category);
        setProductPrice(String(product.price));
        setProductImage(product.image || "");
        setProductDescription(product.description || "");
        setShowProductForm(true);
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        try {
            const result = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            if (result.user.uid !== ADMIN_UID) {
                await signOut(auth);
                setError("Bu hisob admin sifatida ruxsat etilmagan.");
            }
        } catch (error) {
            console.error("Login xatosi:", error);
            setError("Email yoki parol noto'g'ri.");
        }
    };

    const changeStatus = async (orderId, status) => {
        try {
            await updateDoc(doc(db, "orders", orderId), {
                status
            });
        } catch (error) {
            console.error("Holatni o'zgartirishda xato:", error);
            setError("Buyurtma holatini o'zgartirib bo'lmadi.");
        }
    };

    const formatPrice = (price) =>
        Number(price || 0).toLocaleString("uz-UZ") + " so'm";

    if (loading) {
        return <div style={styles.center}>Yuklanmoqda...</div>;
    }

    if (!user || user.uid !== ADMIN_UID) {
        return (
            <div style={styles.loginPage}>
                <form style={styles.loginBox} onSubmit={handleLogin}>
                    <h1>Book Cafe</h1>
                    <p>Admin panelga kirish</p>

                    <input
                        style={styles.input}
                        type="email"
                        placeholder="Email manzil"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <input
                        style={styles.input}
                        type="password"
                        placeholder="Parol"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    {error && <p style={styles.error}>{error}</p>}

                    <button style={{
                        ...styles.loginButton,
                        width: "auto",
                        marginTop: 0,
                        whiteSpace: "nowrap"
                    }} type="submit">
                        Kirish
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div style={styles.page}>
            <header style={{
                ...styles.header,
                display: "block",
                width: "100%",
                boxSizing: "border-box"
            }}>
                <div style={{ width: "100%", boxSizing: "border-box" }}>
                    <h1>Book Cafe</h1>

                    <section style={{ marginBottom: "40px" }}>
                        <div style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "15px",
                            flexWrap: "nowrap",
                            marginBottom: "20px"
                        }}>
                            <button
                                style={{
                                    ...styles.loginButton,
                                    width: "auto",
                                    marginTop: 0,
                                    whiteSpace: "nowrap"
                                }}
                                onClick={uploadProducts}
                            >
                                Mahsulotlarni Firebase'ga yuklash
                            </button>

                            <h2 style={{ margin: 0 }}>Menyu boshqaruvi</h2>

                            <button
                                style={{
                                    ...styles.loginButton,
                                    width: "auto",
                                    marginTop: 0,
                                    whiteSpace: "nowrap"
                                }}
                                onClick={() => {
                                    setEditingProduct(null);
                                    setProductName("");
                                    setProductCategory("Taomlar");
                                    setProductPrice("");
                                    setProductImage("");
                                    setProductDescription("");
                                    setShowProductForm(!showProductForm);
                                }}
                            >
                                + Mahsulot qo‘shish
                            </button>
                        </div>
                        {showProductForm && (
                            <form
                                onSubmit={saveProduct}
                                style={{
                                    background: "#E9F2EC",
                                    color: "#164E3B",
                                    border: "1px solid #164E3B",
                                    borderRadius: "12px",
                                    padding: "12px"
                                }}
                            >
                                <h3>{editingProduct ? "Mahsulotni tahrirlash" : "Yangi mahsulot"}</h3>

                                <input
                                    required
                                    placeholder="Mahsulot nomi"
                                    value={productName}
                                    onChange={(e) => setProductName(e.target.value)}
                                />

                                <select
                                    value={productCategory}
                                    onChange={(e) => setProductCategory(e.target.value)}
                                >
                                    <option>Taomlar</option>
                                    <option>Yengil taomlar</option>
                                    <option>Ichimliklar</option>
                                    <option>Desertlar</option>
                                </select>

                                <input
                                    required
                                    type="number"
                                    min="1"
                                    placeholder="Narxi (so‘m)"
                                    value={productPrice}
                                    onChange={(e) => setProductPrice(e.target.value)}
                                />

                                <input
                                    placeholder="Rasm URL manzili"
                                    value={productImage}
                                    onChange={(e) => setProductImage(e.target.value)}
                                />

                                <textarea
                                    placeholder="Mahsulot haqida qisqacha"
                                    value={productDescription}
                                    onChange={(e) => setProductDescription(e.target.value)}
                                />

                                <button type="submit" style={styles.loginButton}>
                                    {editingProduct ? "O‘zgarishlarni saqlash" : "Mahsulotni qo‘shish"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowProductForm(false);
                                        setEditingProduct(null);
                                    }}
                                >
                                    Bekor qilish
                                </button>
                            </form>
                        )}

                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                            gap: "20px",
                            marginTop: "25px",
                            width: "100%",
                            maxWidth: "100%"
                        }}>
                            {products.map((product) => (
                                <div
                                    key={product.id}
                                    style={{
                                        background: "#FFFFFF",
                                        color: "#164E3B",
                                        border: "1px solid #DDE8E0",
                                        borderRadius: "14px",
                                        overflow: "hidden",
                                        display: "flex",
                                        flexDirection: "column",
                                        minHeight: "300px",
                                        boxShadow: "0 3px 10px rgba(0,0,0,0.06)"
                                    }}
                                >
                                    <img
                                        src={product.image || "https://placehold.co/400x250?text=Book+Cafe"}
                                        alt={product.name}
                                        style={{
                                            width: "100%",
                                            height: "150px",
                                            objectFit: "cover"
                                        }}
                                    />

                                    <div style={{
                                        padding: "14px",
                                        display: "flex",
                                        flexDirection: "column",
                                        flex: 1
                                    }}>
                                        <h3 style={{ margin: "0 0 8px" }}>{product.name}</h3>

                                        <p style={{ margin: "0 0 8px", color: "#668477" }}>
                                            {product.category}
                                        </p>

                                        <strong style={{ fontSize: "17px", marginBottom: "15px" }}>
                                            {Number(product.price).toLocaleString("uz-UZ")} so‘m
                                        </strong>

                                        <div style={{
                                            display: "flex",
                                            gap: "8px",
                                            marginTop: "auto"
                                        }}>
                                            <button
                                                onClick={() => editProduct(product)}
                                                style={{
                                                    flex: 1,
                                                    padding: "9px",
                                                    background: "#164E3B",
                                                    color: "white",
                                                    border: "none",
                                                    borderRadius: "7px",
                                                    cursor: "pointer"
                                                }}
                                            >
                                                Tahrirlash
                                            </button>

                                            <button
                                                onClick={() => deleteProduct(product.id)}
                                                style={{
                                                    flex: 1,
                                                    padding: "9px",
                                                    background: "#FCE8E8",
                                                    color: "#C62828",
                                                    border: "none",
                                                    borderRadius: "7px",
                                                    cursor: "pointer"
                                                }}
                                            >
                                                O‘chirish
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                </div>

                <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                    gap: "15px",
                    marginTop: "25px",
                    marginBottom: "20px"
                }}>
                    <h2 style={{ margin: 0 }}>BUYURTMALAR</h2>

                    <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px"
                    }}>
                        <button
                            style={{
                                ...styles.loginButton,
                                width: "auto",
                                marginTop: 0
                            }}
                            onClick={enableSound}
                            disabled={soundEnabled}
                        >
                            {soundEnabled ? "Ovoz yoqildi ✓" : "Ovozni yoqish 🔔"}
                        </button>

                        <button
                            style={styles.logoutButton}
                            onClick={() => signOut(auth)}
                        >
                            Chiqish
                        </button>
                    </div>
                </div>

            </header>

            <main style={styles.content}>
                <h2 style={{ marginTop: 0, marginBottom: "20px" }}>
                    Buyurtmalar boshqaruvi
                </h2>

                <p style={styles.counter}>
                    Jami buyurtmalar: {orders.length}
                </p>

                {error && <p style={styles.error}>{error}</p>}

                {orders.length === 0 ? (
                    <div style={styles.empty}>
                        Hozircha buyurtmalar mavjud emas.
                    </div>
                ) : (
                    <div style={styles.grid}>
                        {orders.map((order) => (
                            <article
                                style={{
                                    ...styles.card,
                                    ...(order.status === "ready" ? styles.readyCard : {})
                                }}
                                key={order.id}
                            >
                                <div style={styles.cardHeader}>
                                    <h3>Stol № {order.tableNumber}</h3>
                                    <span style={styles.status}>
                                        {order.status}
                                    </span>
                                </div>

                                <div style={styles.items}>
                                    {order.items?.map((item, index) => (
                                        <div key={index} style={styles.item}>
                                            <span>
                                                {item.name} × {item.quantity}
                                            </span>
                                            <strong>
                                                {formatPrice(item.price * item.quantity)}
                                            </strong>
                                        </div>
                                    ))}
                                </div>

                                <div style={styles.total}>
                                    <span>Jami:</span>
                                    <strong>{formatPrice(order.total)}</strong>
                                </div>

                                <label style={styles.label}>
                                    Buyurtma holati
                                </label>

                                <select
                                    style={styles.select}
                                    value={order.status}
                                    onChange={(e) =>
                                        changeStatus(order.id, e.target.value)
                                    }
                                >
                                    <option style={{ background: "#164E3B", color: "#FFFFFF" }} value="new">Yangi</option>
                                    <option style={{ background: "#164E3B", color: "#FFFFFF" }} value="accepted">Qabul qilindi</option>
                                    <option style={{ background: "#164E3B", color: "#FFFFFF" }} value="preparing">Tayyorlanmoqda</option>
                                    <option style={{ background: "#164E3B", color: "#FFFFFF" }} value="ready">Tayyor</option>
                                </select>
                            </article>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

const styles = {
    page: {
        minHeight: "100vh",
        background: "#E9F2EC",
        color: "#164E3B",
        fontFamily: "Arial, sans-serif"
    },
    center: {
        padding: 50,
        textAlign: "center"
    },
    loginPage: {
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#164E3B",
        padding: 20
    },
    loginBox: {
        width: "100%",
        maxWidth: 380,
        background: "white",
        padding: 30,
        borderRadius: 16,
        boxSizing: "border-box"
    },
    input: {
        width: "100%",
        padding: 13,
        marginTop: 14,
        border: "1px solid #ddd",
        borderRadius: 8,
        boxSizing: "border-box"
    },
    loginButton: {
        width: "100%",
        padding: 14,
        marginTop: 18,
        background: "#164E3B",
        color: "white",
        border: 0,
        borderRadius: 8,
        cursor: "pointer"
    },
    error: {
        color: "#c0392b",
        fontSize: 14
    },
    header: {
        background: "#164E3B",
        color: "white",
        padding: "20px 5%",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
    },
    logoutButton: {
        padding: "10px 18px",
        border: 0,
        borderRadius: 8,
        cursor: "pointer"
    },
    content: {
        padding: "30px 5%"
    },
    counter: {
        color: "#567568"
    },
    empty: {
        background: "white",
        padding: 30,
        borderRadius: 12,
        textAlign: "center"
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: 20
    },
    card: {
        background: "white",
        padding: 20,
        borderRadius: 14,
        boxShadow: "0 3px 12px #0000000d"
    },
    cardHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 10
    },
    readyCard: {
        background: "#DFF5E5",
        border: "2px solid #2E8B57"
    },
    status: {
        background: "#E9F2EC",
        padding: "6px 10px",
        borderRadius: 20,
        fontSize: 12
    },
    items: {
        marginTop: 18
    },
    item: {
        display: "flex",
        justifyContent: "space-between",
        gap: 10,
        padding: "9px 0",
        borderBottom: "1px solid #eee",
        fontSize: 14
    },
    total: {
        display: "flex",
        justifyContent: "space-between",
        marginTop: 18,
        fontSize: 17
    },
    label: {
        display: "block",
        marginTop: 20,
        marginBottom: 8,
        fontSize: 13
    },
    select: {
        width: "100%",
        padding: "12px",
        borderRadius: "8px",
        border: "1px solid #D1D5DB",
        background: "#164E3B",
        color: "#FFFFFF",
        fontSize: "14px",
        outline: "none",
        cursor: "pointer"
    }
};

export default Admin;
