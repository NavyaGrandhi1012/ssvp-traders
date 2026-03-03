import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './App.css'; 

// --- Configuration ---
const TRADER_NAME = "SSVP Traders";
const TRADER_PHONE = "9866400125";
const CREDIT_ALERT_DAYS = 3;

// Simulated Data Storage (Global Mock Database)
// UPDATED to include amountPaid and balanceDue for credit tracking
let simulatedOrders = [
    {
        _id: 'ord1', 
        traderId: 'demo-trader-123', 
        customerPhone: '9999900000', 
        customerName: 'Raja K.', 
        customerAddress: '45-B, Gachibowli, Hyderabad',
        orderType: 'Delivery',
        deliveryStatus: 'Yet to Deliver', 
        totalPrice: 480.00,
        amountPaid: 0.00, // New field
        balanceDue: 480.00, // New field
        items: [{ itemId: 'r2a', name: 'Rice (Bell, 5kg)', quantity: 1, rateAtTimeOfOrder: 480.00 }],
        orderDate: new Date(Date.now() - 3600000).toISOString()
    },
    // Example of a 5-day old order with pending balance to trigger the alert
    {
        _id: 'ord2', 
        traderId: 'demo-trader-123', 
        customerPhone: '9876543210', 
        customerName: 'Sita M.', 
        customerAddress: '10-A, Koti, Hyderabad',
        orderType: 'Delivery',
        deliveryStatus: 'Yet to Deliver', 
        totalPrice: 1500.00,
        amountPaid: 500.00,
        balanceDue: 1000.00,
        items: [{ itemId: 'f2c', name: 'Atta (Whole Wheat, 50kg)', quantity: 1, rateAtTimeOfOrder: 1500.00 }],
        orderDate: new Date(Date.now() - (5 * 24 * 60 * 60 * 1000)).toISOString() // 5 days ago
    },
];
let simulatedBulkSupplies = [
    {
        _id: 'supp1',
        traderId: 'demo-trader-123',
        supplierName: 'ABC Wholesalers',
        supplyItem: 'Sugar (50kg)',
        quantity: 10,
        price: 2500.00,
        paymentStatus: 'Pending',
        paymentProof: null, 
        orderDate: new Date(Date.now() - 86400000).toISOString()
    }
];
let simulatedInventory = []; 

// --- Main App Component ---
export default function App() {
    const [loggedIn, setLoggedIn] = useState(false);
    const [traderId, setTraderId] = useState(null);
    const [name, setName] = useState(TRADER_NAME);
    const [phone, setPhone] = useState(TRADER_PHONE);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        
        // --- SIMULATED LOGIN ---
        if (name === TRADER_NAME && phone === TRADER_PHONE) {
            setTraderId('demo-trader-123');
            setLoggedIn(true);
        } else {
            setError('Login failed. Please check credentials.');
        }
        // --- END SIMULATED LOGIN ---
        
        setIsLoading(false);
    };

    // --- RENDER LOGIN PAGE ---
    if (!loggedIn) {
        return (
            <div className="login-page">
                <div className="login-card">
                    <div className="login-header">
                        <h1>Welcome to</h1>
                        <h2>{TRADER_NAME}</h2>
                    </div>
                    
                    <form onSubmit={handleLogin}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label className="label" htmlFor="name">Trader Name</label>
                            <input
                                id="name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="input-field"
                                placeholder="Enter trader name"
                                required
                            />
                        </div>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label className="label" htmlFor="phone">Phone Number</label>
                            <input
                                id="phone"
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="input-field"
                                placeholder="Enter phone number"
                                required
                            />
                        </div>
                        {error && <p className="login-error">{error}</p>}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="button-primary"
                                style={{ opacity: isLoading ? 0.6 : 1, width: '100%' }}
                            >
                                {isLoading ? 'Logging In...' : 'Login'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    return <Dashboard traderId={traderId} />;
}

// --- Dashboard Component (after login) ---
function Dashboard({ traderId }) {
    const [selectedTab, setSelectedTab] = useState('Order'); 
    
    const [items, setItems] = useState([]); 
    const [customerOrders, setCustomerOrders] = useState([]); 
    const [allBulkSupplies, setAllBulkSupplies] = useState([]);

    const [notification, setNotification] = useState({ message: '', type: '' });

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification({ message: '', type: '' }), 3000);
    };

    const fetchData = useCallback(async () => {
        // Hardcoded Catalog Items
        const hardcodedItems = [

/* ================= RICE ================= */
{ _id: 'r_am_5', name: 'Rice', category: 'Rice', rate: 250, brand: 'Amul', weight: '5kg' },
{ _id: 'r_am_10', name: 'Rice', category: 'Rice', rate: 480, brand: 'Amul', weight: '10kg' },
{ _id: 'r_am_26', name: 'Rice', category: 'Rice', rate: 1150, brand: 'Amul', weight: '26kg' },

{ _id: 'r_ko_5', name: 'Rice', category: 'Rice', rate: 240, brand: 'Kokila', weight: '5kg' },
{ _id: 'r_ko_10', name: 'Rice', category: 'Rice', rate: 470, brand: 'Kokila', weight: '10kg' },
{ _id: 'r_ko_26', name: 'Rice', category: 'Rice', rate: 1100, brand: 'Kokila', weight: '26kg' },

{ _id: 'r_be_5', name: 'Rice', category: 'Rice', rate: 230, brand: 'Bell', weight: '5kg' },
{ _id: 'r_be_10', name: 'Rice', category: 'Rice', rate: 450, brand: 'Bell', weight: '10kg' },
{ _id: 'r_be_26', name: 'Rice', category: 'Rice', rate: 1050, brand: 'Bell', weight: '26kg' },

{ _id: 'r_la_5', name: 'Rice', category: 'Rice', rate: 235, brand: 'Lalitha', weight: '5kg' },
{ _id: 'r_la_10', name: 'Rice', category: 'Rice', rate: 460, brand: 'Lalitha', weight: '10kg' },
{ _id: 'r_la_26', name: 'Rice', category: 'Rice', rate: 1080, brand: 'Lalitha', weight: '26kg' },

{ _id: 'r_ak_5', name: 'Rice', category: 'Rice', rate: 260, brand: 'Akshaya Jeera', weight: '5kg' },
{ _id: 'r_ak_10', name: 'Rice', category: 'Rice', rate: 500, brand: 'Akshaya Jeera', weight: '10kg' },
{ _id: 'r_ak_26', name: 'Rice', category: 'Rice', rate: 1200, brand: 'Akshaya Jeera', weight: '26kg' },

/* ================= DALLS ================= */
{ _id: 'd_mo_1', name: 'Moong Dall', category: 'Dalls/Pulses', rate: 120, weight: '1kg' },
{ _id: 'd_mo_50', name: 'Moong Dall', category: 'Dalls/Pulses', rate: 4800, weight: '50kg' },

{ _id: 'd_to_1', name: 'Toor Dall', category: 'Dalls/Pulses', rate: 130, weight: '1kg' },
{ _id: 'd_to_50', name: 'Toor Dall', category: 'Dalls/Pulses', rate: 5200, weight: '50kg' },

{ _id: 'd_ur_1', name: 'Urad Dall', category: 'Dalls/Pulses', rate: 140, weight: '1kg' },
{ _id: 'd_ur_50', name: 'Urad Dall', category: 'Dalls/Pulses', rate: 5500, weight: '50kg' },

{ _id: 'd_bg_1', name: 'Bengal Gram Dall', category: 'Dalls/Pulses', rate: 110, weight: '1kg' },
{ _id: 'd_bg_50', name: 'Bengal Gram Dall', category: 'Dalls/Pulses', rate: 4500, weight: '50kg' },

{ _id: 'd_ba_1', name: 'Batani', category: 'Dalls/Pulses', rate: 100, weight: '1kg' },
{ _id: 'd_ba_50', name: 'Batani', category: 'Dalls/Pulses', rate: 4000, weight: '50kg' },

/* ================= FLOURS ================= */
{ _id: 'f_at_1', name: 'Atta (Whole Wheat)', category: 'Flours', rate: 55, weight: '1kg' },
{ _id: 'f_at_5', name: 'Atta (Whole Wheat)', category: 'Flours', rate: 250, weight: '5kg' },
{ _id: 'f_at_50', name: 'Atta (Whole Wheat)', category: 'Flours', rate: 2200, weight: '50kg' },

{ _id: 'f_ma_1', name: 'Maida', category: 'Flours', rate: 50, weight: '1kg' },
{ _id: 'f_ma_5', name: 'Maida', category: 'Flours', rate: 230, weight: '5kg' },
{ _id: 'f_ma_50', name: 'Maida', category: 'Flours', rate: 2000, weight: '50kg' },

{ _id: 'f_gr_1', name: 'Gram Flour (Besan)', category: 'Flours', rate: 70, weight: '1kg' },
{ _id: 'f_gr_5', name: 'Gram Flour (Besan)', category: 'Flours', rate: 320, weight: '5kg' },
{ _id: 'f_gr_50', name: 'Gram Flour (Besan)', category: 'Flours', rate: 3000, weight: '50kg' },

/* ================= OILS ================= */
{ _id: 'o_p_1', name: 'Palm Oil', category: 'Oils', rate: 120, weight: '1L' },
{ _id: 'o_p_5', name: 'Palm Oil', category: 'Oils', rate: 580, weight: '5L' },
{ _id: 'o_p_15l', name: 'Palm Oil', category: 'Oils', rate: 1650, weight: '15L' },
{ _id: 'o_p_15kg', name: 'Palm Oil', category: 'Oils', rate: 1700, weight: '15kg' },

{ _id: 'o_f_1', name: 'Refined Oil', category: 'Oils', rate: 130, brand: 'Freedom', weight: '1L' },
{ _id: 'o_f_5', name: 'Refined Oil', category: 'Oils', rate: 620, brand: 'Freedom', weight: '5L' },
{ _id: 'o_f_15l', name: 'Refined Oil', category: 'Oils', rate: 1750, brand: 'Freedom', weight: '15L' },
{ _id: 'o_f_15kg', name: 'Refined Oil', category: 'Oils', rate: 1800, brand: 'Freedom', weight: '15kg' },

{ _id: 'o_g_1', name: 'Refined Oil', category: 'Oils', rate: 125, brand: 'Gold Drop', weight: '1L' },
{ _id: 'o_g_5', name: 'Refined Oil', category: 'Oils', rate: 600, brand: 'Gold Drop', weight: '5L' },
{ _id: 'o_g_15l', name: 'Refined Oil', category: 'Oils', rate: 1700, brand: 'Gold Drop', weight: '15L' },
{ _id: 'o_g_15kg', name: 'Refined Oil', category: 'Oils', rate: 1750, brand: 'Gold Drop', weight: '15kg' },

/* ================= SUGAR ================= */
{ _id: 's_1', name: 'Sugar', category: 'Staples', rate: 55, weight: '1kg' },
{ _id: 's_25', name: 'Sugar', category: 'Staples', rate: 1350, weight: '25kg' },
{ _id: 's_50', name: 'Sugar', category: 'Staples', rate: 2600, weight: '50kg' },

/* ================= IDLI RAVVA ================= */
{ _id: 'ir_g_1', name: 'Idli Ravva', category: 'Idli Ravva', rate: 50, brand: 'Ganesh', weight: '1kg' },
{ _id: 'ir_g_5', name: 'Idli Ravva', category: 'Idli Ravva', rate: 240, brand: 'Ganesh', weight: '5kg' },
{ _id: 'ir_g_50', name: 'Idli Ravva', category: 'Idli Ravva', rate: 2200, brand: 'Ganesh', weight: '50kg' },

{ _id: 'ir_d_1', name: 'Idli Ravva', category: 'Idli Ravva', rate: 48, brand: 'Dhrani', weight: '1kg' },
{ _id: 'ir_n_1', name: 'Idli Ravva', category: 'Idli Ravva', rate: 52, brand: 'Netaji', weight: '1kg' },
{ _id: 'ir_p_1', name: 'Idli Ravva', category: 'Idli Ravva', rate: 49, brand: 'Postbox', weight: '1kg' },
{ _id: 'ir_a_1', name: 'Idli Ravva', category: 'Idli Ravva', rate: 53, brand: 'Akshaya', weight: '1kg' },

/* ================= CATTLE FEED ================= */
{ _id: 'cf_gh_20', name: 'Gram Husk', category: 'Cattle Feed', rate: 900, weight: '20kg' },
{ _id: 'cf_br_50', name: 'Broken Rice', category: 'Cattle Feed', rate: 1800, weight: '50kg' },
{ _id: 'cf_bg_50', name: 'Black Gram Residues', category: 'Cattle Feed', rate: 2000, weight: '50kg' },

];
        setItems(hardcodedItems); 

        // Simulated Fetching of Dynamic Data
        setCustomerOrders([...simulatedOrders].filter(o => o.traderId === traderId).sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate)));
        setAllBulkSupplies([...simulatedBulkSupplies].filter(s => s.traderId === traderId).sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate)));

    }, [traderId]);

    useEffect(() => {
        fetchData();
        // Set an interval to check for credit alerts periodically (e.g., every hour)
        const alertInterval = setInterval(() => {
            const pendingAlerts = simulatedOrders.filter(order => {
                if (order.balanceDue > 0) {
                    const orderDate = new Date(order.orderDate);
                    const diffTime = Math.abs(new Date() - orderDate);
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    return diffDays >= CREDIT_ALERT_DAYS;
                }
                return false;
            });

            if (pendingAlerts.length > 0) {
                showNotification(`🚨 ALERT: ${pendingAlerts.length} customer(s) have pending balances for ${CREDIT_ALERT_DAYS}+ days! Check 'Credit/Pending' tab.`, 'error');
            }
        }, 3600000); // Check every hour
        
        return () => clearInterval(alertInterval); // Cleanup on unmount
    }, [fetchData]);
    
    // Tab definitions
    const tabs = [
        { name: 'Order', component: <OrderTab items={items} traderId={traderId} fetchData={fetchData} showNotification={showNotification} /> },
        { name: 'Customer Orders', component: <CustomerOrdersTab customerOrders={customerOrders} fetchData={fetchData} showNotification={showNotification} traderId={traderId} traderPhone={TRADER_PHONE} traderName={TRADER_NAME} /> },
        { name: 'Credit/Pending', component: <CreditPendingTab customerOrders={customerOrders} fetchData={fetchData} showNotification={showNotification} /> }, // NEW TAB
        { name: 'Bulk Supplies', component: <BulkSuppliesTab traderId={traderId} allBulkSupplies={allBulkSupplies} fetchData={fetchData} showNotification={showNotification} /> },
        { name: 'Inventory', component: <InventoryTab items={items} traderId={traderId} showNotification={showNotification} /> }, 
    ];
    
    const activeTab = tabs.find(t => t.name === selectedTab);

    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
            {notification.message && (
                <div className={`notification ${notification.type === 'success' ? 'success' : 'error'}`}>
                    {notification.message}
                </div>
            )}
            <header className="header">
                <div className="header-content" style={{ padding: '1.5rem 0 0.5rem 0' }}>
                    <h1 style={{ margin: 0 }}>{TRADER_NAME} Dashboard</h1>
                    <p style={{ color: '#475569', fontSize: '0.9rem' }}>Logged in as: {TRADER_NAME}</p>
                </div>
                <nav className="tab-nav">
                    {tabs.map((tab) => (
                        <button
                            key={tab.name}
                            className={`tab-button ${selectedTab === tab.name ? 'active' : ''}`}
                            onClick={() => setSelectedTab(tab.name)}
                        >
                            {tab.name}
                        </button>
                    ))}
                </nav>
            </header>
            <main>
                {activeTab ? activeTab.component : <p>Select a tab.</p>}
            </main>
        </div>
    );
}


// ====================================================================================
// --- 1. Order Tab Component (Order Placement) ---
// ====================================================================================

function OrderTab({ items, traderId, fetchData, showNotification }) {
    const [cart, setCart] = useState([]);
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [orderType, setOrderType] = useState('Delivery'); 

    const structuredCatalog = useMemo(() => {
        if (!items || items.length === 0) return {};
        return items.reduce((acc, item) => {
            const category = item.category || 'Other';
            if (!acc[category]) acc[category] = {};
            const mainItemKey = `${item.name}${item.brand ? ` - ${item.brand}` : ''}`;
            if (!acc[category][mainItemKey]) acc[category][mainItemKey] = [];
            acc[category][mainItemKey].push(item);
            return acc;
        }, {});
    }, [items]);

    const categoryOrder = ['Rice', 'Flours', 'Idli Ravva', 'Oils', 'Dalls/Pulses', 'Staples', 'Other']; 
    const subtotal = cart.reduce((sum, c) => sum + c.rate * c.quantity, 0);

    const addToCart = (item) => {
        setCart(prevCart => {
            const existing = prevCart.find(c => c.itemId === item._id);
            if (existing) {
                return prevCart.map(c => c.itemId === item._id ? { ...c, quantity: c.quantity + 1 } : c);
            }
            const details = [item.brand, item.weight].filter(Boolean).join(', ');
            const displayName = `${item.name}${details ? ` (${details})` : ''}`; 
            
            return [...prevCart, { 
                itemId: item._id, 
                name: displayName, 
                rate: item.rate, 
                quantity: 1 
            }];
        });
    };

    const updateQuantity = (itemId, newQuantity) => {
        if (newQuantity <= 0) {
            setCart(cart.filter(c => c.itemId !== itemId));
        } else {
            setCart(cart.map(c => c.itemId === itemId ? { ...c, quantity: newQuantity } : c));
        }
    };

    const placeOrder = async () => {
        if (!customerPhone || !customerName || cart.length === 0) {
            showNotification('Please enter customer name, phone, and add items to the cart.', 'error');
            return;
        }

        if (orderType === 'Delivery' && !customerAddress) {
             showNotification('Please enter the customer address for delivery orders.', 'error');
            return;
        }

        const total = subtotal;

        const orderData = {
            _id: `ord${simulatedOrders.length + 1}`, 
            traderId,
            customerPhone,
            customerName, 
            customerAddress: orderType === 'Delivery' ? customerAddress : 'N/A (Shop Pickup)',
            orderType,
            deliveryStatus: orderType === 'Delivery' ? 'Yet to Deliver' : 'Completed (Pickup)', 
            totalPrice: total,
            amountPaid: 0.00, // Initial payment: 0
            balanceDue: total, // Initial balance: Total Price
            items: cart.map(c => ({ 
                itemId: c.itemId, 
                name: c.name,
                quantity: c.quantity,
                rateAtTimeOfOrder: c.rate 
            })),
            orderDate: new Date().toISOString()
        };
        
        try {
            simulatedOrders.push(orderData); 
            
            showNotification(`${orderType} order placed successfully! Total: ₹${total.toFixed(2)}. Customer has a pending balance of ₹${total.toFixed(2)}.`);
            setCart([]);
            setCustomerPhone('');
            setCustomerName(''); 
            setCustomerAddress('');
            fetchData(); 
            
        } catch (err) {
            showNotification('Failed to place order (Simulated Error)', 'error');
        }
    };

    const renderCatalogItems = (itemsList) => {
        const sortedList = [...itemsList].sort((a, b) => {
            const getWeightValue = (w) => {
                if (!w) return 9999;
                const match = w.match(/(\d+)(kg|L)/i);
                if (match) return parseInt(match[1]) * (match[2].toLowerCase() === 'l' ? 1000 : 1);
                return 9999;
            };
            return getWeightValue(a.weight) - getWeightValue(b.weight);
        });

        return sortedList.map(item => (
            <div key={item._id} className="list-item item-row" style={{ flexDirection: 'column', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                    <p style={{ fontWeight: '600' }}>{item.weight || (item.brand ? item.brand : item.name)}</p>
                    <button onClick={() => addToCart(item)} className="button-qty" style={{ marginLeft: '1rem', width: 'auto', padding: '0 0.5rem' }}>Add</button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', marginTop: '0.25rem' }}>
                    <p style={{ fontSize: '0.8rem', color: '#64748b' }}>{[item.brand, item.weight].filter(Boolean).join(' / ')}</p>
                    <p style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#334155' }}>₹{item.rate.toFixed(2)}</p>
                </div>
            </div>
        ));
    };


    return (
        <div className="card">
            <h2 className="card-title">Place Customer Order</h2>
            
            {/* Order Type Selector */}
            <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.5rem', alignItems: 'center', padding: '0.5rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', backgroundColor: '#f8fafc' }}>
                <p style={{ fontWeight: '600', color: '#334155' }}>Order Type:</p>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="radio" name="orderType" value="Delivery" checked={orderType === 'Delivery'} onChange={(e) => setOrderType(e.target.value)} />
                    **Delivery**
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="radio" name="orderType" value="Pickup" checked={orderType === 'Pickup'} onChange={(e) => setOrderType(e.target.value)} />
                    **Shop Pickup**
                </label>
            </div>

            {/* Customer Details */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="input-field" placeholder="Customer Name*" required />
                <input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="input-field" placeholder="Customer Phone Number*" required />
            </div>

            {/* Address Field (Visible only for Delivery) */}
            {orderType === 'Delivery' && (
                <div style={{ marginBottom: '1.5rem' }}>
                    <textarea value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} className="input-field" placeholder="Customer Address for Delivery (Required)" rows="2" required />
                </div>
            )}

            <div className="order-grid">
                {/* CATALOG (Left Column) */}
                <div className="catalog-column">
                    <h3 className="section-subtitle" style={{marginBottom: '0'}}>Product Catalog</h3>
                    <div className="list-container catalog-list-scroll">
                        {Object.keys(structuredCatalog).length === 0 ? (
                            <p className="empty-state">Catalog data is loading or empty...</p>
                        ) : (
                            categoryOrder.filter(cat => structuredCatalog[cat]).concat(
                                Object.keys(structuredCatalog).filter(cat => !categoryOrder.includes(cat))
                            ).map(category => (
                                <div key={category} style={{ borderBottom: '1px solid #e2e8f0', padding: '1rem 0' }}>
                                    <h4 style={{ fontWeight: 'bold', color: '#1e40af', padding: '0 1rem', marginBottom: '0.5rem' }}>{category}</h4>
                                    <div style={{ padding: '0 1rem' }}>
                                        {Object.keys(structuredCatalog[category]).map(mainItemKey => (
                                            <div key={mainItemKey} style={{ marginBottom: '1rem', border: '1px solid #f1f5f9', borderRadius: '0.375rem', padding: '0.5rem' }}>
                                                <p style={{ fontWeight: '600', color: '#334155', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.25rem', marginBottom: '0.5rem' }}>{mainItemKey}</p>
                                                {renderCatalogItems(structuredCatalog[category][mainItemKey])}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* CART (Right Column - Fixed Footer) */}
                <div className="cart-column">
                    <h3 className="section-subtitle">Cart</h3>
                    
                    {/* Cart Items List (Scrollable Part) */}
                    <div className="cart-items-list-scroll">
                        {cart.length === 0 ? <p className="empty-state">No items in cart</p> :
                        cart.map(c => (
                            <div key={c.itemId} className="list-item item-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                                <p style={{ fontWeight: '600', width: '100%' }}>{c.name}</p>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem', width: '100%' }}>
                                    <p style={{ fontSize: '0.875rem', color: '#64748b' }}>₹{c.rate.toFixed(2)} x {c.quantity} = **₹{(c.rate * c.quantity).toFixed(2)}**</p>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <button onClick={() => updateQuantity(c.itemId, c.quantity - 1)} className="button-qty">-</button>
                                        <span style={{ fontWeight: 'bold', minWidth: '1.5rem', textAlign: 'center' }}>{c.quantity}</span>
                                        <button onClick={() => updateQuantity(c.itemId, c.quantity + 1)} className="button-qty">+</button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Cart Summary and Place Order Button (Fixed Footer) */}
                    {cart.length > 0 && (
                        <div className="cart-footer">
                            <div style={{ textAlign: 'right', borderTop: '1px solid #e2e8f0', paddingTop: '1rem', marginBottom: '1rem' }}>
                                <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#334155' }}>Subtotal: ₹{subtotal.toFixed(2)}</p>
                            </div>
                            <button onClick={placeOrder} className="button-success" style={{ width: '100%' }}>
                                {orderType === 'Delivery' ? 'Place Delivery Order' : 'Complete Shop Pickup'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ====================================================================================
// --- 2. Customer Orders Tab (Delivery Tracking and Billing) ---
// ====================================================================================

function CustomerOrdersTab({ customerOrders, fetchData, showNotification, traderName, traderPhone }) {
    const [selectedOrder, setSelectedOrder] = useState(null);

    // Calculate total pending amount for all customers
    const totalPendingAmount = customerOrders.reduce((sum, order) => {
        return sum + order.balanceDue;
    }, 0);

    // Calculate pending amount for a specific customer (used in details view)
    const customerTotalPendingAmount = useMemo(() => {
        if (!selectedOrder) return 0;
        return customerOrders.filter(o => o.customerPhone === selectedOrder.customerPhone && o.balanceDue > 0)
                             .reduce((sum, order) => sum + order.balanceDue, 0);
    }, [customerOrders, selectedOrder]);


    const handleMarkDelivered = (orderId) => {
        const orderIndex = simulatedOrders.findIndex(o => o._id === orderId);
        if (orderIndex !== -1) {
            simulatedOrders[orderIndex].deliveryStatus = 'Delivered';
            simulatedOrders[orderIndex].deliveryDate = new Date().toISOString();
            
            showNotification(`Order for ${simulatedOrders[orderIndex].customerName} marked as Delivered.`);
            setSelectedOrder(null); 
            fetchData(); 
        }
    };

    const printBill = (order) => {
        const billWindow = window.open('', '_blank');
        billWindow.document.write(`
            <html>
            <head>
                <title>Invoice - ${order.customerName}</title>
                <style>
                    body { font-family: Arial, sans-serif; font-size: 12px; margin: 0; padding: 20px; }
                    .invoice { width: 300px; margin: 0 auto; border: 1px solid #000; padding: 10px; }
                    .header h1 { font-size: 16px; margin: 0; text-align: center; }
                    .header p { font-size: 10px; margin: 2px 0; text-align: center; }
                    .info { margin: 10px 0; border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 5px 0; }
                    .info p { margin: 2px 0; }
                    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                    th, td { text-align: left; padding: 5px; border-bottom: 1px solid #eee; }
                    th { border-bottom: 1px dashed #000; }
                    .total { text-align: right; font-weight: bold; padding-top: 10px; border-top: 1px dashed #000; }
                    .pending { color: #dc2626; font-size: 14px;}
                    @media print {
                        .invoice { width: 100%; border: none; padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="invoice">
                    <div class="header">
                        <h1>${traderName}</h1>
                        <p>Phone: ${traderPhone}</p>
                        <p>CASH MEMO</p>
                    </div>
                    
                    <div class="info">
                        <p><strong>Bill No:</strong> ${order._id}</p>
                        <p><strong>Date:</strong> ${new Date(order.orderDate).toLocaleDateString()}</p>
                        <p><strong>Customer:</strong> ${order.customerName}</p>
                        <p><strong>Address:</strong> ${order.customerAddress}</p>
                        <p><strong>Phone:</strong> ${order.customerPhone}</p>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th style="text-align: right;">Qty</th>
                                <th style="text-align: right;">Rate</th>
                                <th style="text-align: right;">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${order.items.map(item => `
                                <tr>
                                    <td>${item.name}</td>
                                    <td style="text-align: right;">${item.quantity}</td>
                                    <td style="text-align: right;">${item.rateAtTimeOfOrder.toFixed(2)}</td>
                                    <td style="text-align: right;">${(item.rateAtTimeOfOrder * item.quantity).toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>

                    <div class="total">
                        <p>Total Amount: ₹${order.totalPrice.toFixed(2)}</p>
                        <p>Amount Paid: ₹${order.amountPaid.toFixed(2)}</p>
                        ${order.balanceDue > 0 ? `<p class="pending">Balance Due: ₹${order.balanceDue.toFixed(2)}</p>` : `<p style="color: #059669;">Balance: ₹0.00 (PAID)</p>`}
                    </div>
                    <p style="text-align: center; margin-top: 15px; font-size: 10px;">Thank you for your business!</p>
                </div>
                <script>
                    window.onload = function() {
                        window.print();
                        window.onafterprint = function() {
                            // window.close(); // Uncomment to close automatically after print
                        };
                    };
                </script>
            </body>
            </html>
        `);
        billWindow.document.close();
    };

    if (selectedOrder) {
        return (
            <OrderDetailView 
                order={selectedOrder} 
                customerTotalPendingAmount={customerTotalPendingAmount}
                onClose={() => setSelectedOrder(null)} 
                onMarkDelivered={handleMarkDelivered} 
                onPrintBill={printBill}
                fetchData={fetchData}
                showNotification={showNotification}
            />
        );
    }


    return (
        <div className="card">
            <h2 className="card-title">Customer Orders History</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', padding: '0.75rem', border: '1px solid #fecaca', borderRadius: '0.5rem', backgroundColor: '#fee2e2' }}>
                <p style={{ fontWeight: '600', margin: 0, color: '#b91c1c' }}>Total Pending Customer Payment:</p>
                <p style={{ fontWeight: 'bold', margin: 0, fontSize: '1.25rem', color: '#b91c1c' }}>₹{totalPendingAmount.toFixed(2)}</p>
            </div>

            {customerOrders.length === 0 ? <p className="empty-state">No orders found yet.</p> : (
                <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                    <table className="order-table">
                        <thead>
                            <tr style={{ backgroundColor: '#f1f5f9' }}>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Type</th>
                                <th>Delivery Status</th>
                                <th style={{ textAlign: 'right' }}>Total</th>
                                <th style={{ textAlign: 'right' }}>Balance Due</th>
                                <th style={{ textAlign: 'center' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customerOrders.map(order => {
                                const orderDate = new Date(order.orderDate);
                                const diffTime = Math.abs(new Date() - orderDate);
                                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                const isAlert = order.balanceDue > 0 && diffDays >= CREDIT_ALERT_DAYS;

                                return (
                                <tr key={order._id}>
                                    <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                                    <td>{order.customerName}</td>
                                    <td>{order.orderType}</td>
                                    <td style={{ color: order.deliveryStatus === 'Yet to Deliver' ? '#ef4444' : '#059669', fontWeight: 'bold' }}>
                                        {order.deliveryStatus}
                                    </td>
                                    <td style={{ textAlign: 'right' }}>₹{order.totalPrice.toFixed(2)}</td>
                                    <td style={{ textAlign: 'right', fontWeight: 'bold', color: order.balanceDue > 0 ? (isAlert ? '#991b1b' : '#b91c1c') : '#059669' }}>
                                        ₹{order.balanceDue.toFixed(2)} {isAlert && '🚨'}
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <button onClick={() => setSelectedOrder(order)} className="button-detail">Details</button>
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// Order Detail View Component
function OrderDetailView({ order, customerTotalPendingAmount, onClose, onMarkDelivered, onPrintBill, fetchData, showNotification }) {
    const isPendingDelivery = order.deliveryStatus === 'Yet to Deliver';
    const [paidAmount, setPaidAmount] = useState(0);

    useEffect(() => {
        setPaidAmount(order.balanceDue); // Initialize with the full balance due
    }, [order]);

    const handlePayment = () => {
        const amount = parseFloat(paidAmount);
        if (isNaN(amount) || amount <= 0) {
            showNotification('Please enter a valid payment amount.', 'error');
            return;
        }

        const orderIndex = simulatedOrders.findIndex(o => o._id === order._id);
        if (orderIndex !== -1) {
            const currentOrder = simulatedOrders[orderIndex];
            const newAmountPaid = currentOrder.amountPaid + amount;
            let newBalance = currentOrder.totalPrice - newAmountPaid;

            if (newBalance < 0) {
                // If overpaid, set balance to 0 and calculate change/refund (simplified here)
                newBalance = 0;
            }
            
            simulatedOrders[orderIndex].amountPaid = newAmountPaid;
            simulatedOrders[orderIndex].balanceDue = newBalance;
            
            showNotification(`Payment of ₹${amount.toFixed(2)} recorded. New balance: ₹${newBalance.toFixed(2)}`, newBalance === 0 ? 'success' : 'primary');
            fetchData();
            onClose(); // Close to refresh view
        }
    };

    const handleClearBalance = () => {
        const amount = order.balanceDue;
        if (amount <= 0) {
            showNotification('Balance is already cleared.', 'success');
            return;
        }

        const orderIndex = simulatedOrders.findIndex(o => o._id === order._id);
        if (orderIndex !== -1) {
            simulatedOrders[orderIndex].amountPaid += amount;
            simulatedOrders[orderIndex].balanceDue = 0;

            showNotification(`Balance of ₹${amount.toFixed(2)} cleared!`, 'success');
            fetchData();
            onClose();
        }
    };


    return (
        <div className="card detail-view">
            <h2 className="card-title">Order Details: {order.customerName}</h2>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <button onClick={onClose} className="button-primary">← Back to Orders</button>
                <button onClick={() => onPrintBill(order)} className="button-secondary">🖨️ Print Bill</button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', border: '1px solid #e2e8f0', padding: '1rem', borderRadius: '0.5rem' }}>
                <div>
                    <p><strong>Customer:</strong> {order.customerName} ({order.customerPhone})</p>
                    <p><strong>Delivery Type:</strong> {order.orderType}</p>
                    <p><strong>Address:</strong> {order.customerAddress}</p>
                    <p><strong>Order Date:</strong> {new Date(order.orderDate).toLocaleString()}</p>
                </div>
                <div>
                    <p><strong>Order Status:</strong> 
                        <span style={{ color: isPendingDelivery ? '#ef4444' : '#059669', fontWeight: 'bold' }}> {order.deliveryStatus}</span>
                    </p>
                    <p><strong>Total Price:</strong> ₹{order.totalPrice.toFixed(2)}</p>
                    <p><strong>Amount Paid:</strong> ₹{order.amountPaid.toFixed(2)}</p>
                    <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                        <p style={{ fontWeight: '600' }}>Balance Due: 
                            <span style={{ color: order.balanceDue > 0 ? '#b91c1c' : '#059669' }}> ₹{order.balanceDue.toFixed(2)}</span>
                        </p>
                    </div>
                </div>
            </div>

            {isPendingDelivery && (
                <div style={{ padding: '1rem', backgroundColor: '#fef3c7', borderRadius: '0.5rem', marginBottom: '1.5rem', textAlign: 'center' }}>
                    <p style={{ fontWeight: 'bold', color: '#b45309', margin: '0 0 0.5rem 0' }}>Action Required:</p>
                    <button 
                        onClick={() => onMarkDelivered(order._id)} 
                        className="button-success"
                    >
                        Mark as Delivered
                    </button>
                </div>
            )}
            
            {order.balanceDue > 0 && (
                <div style={{ padding: '1rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
                    <h3 style={{marginTop: 0, color: '#334155'}}>Receive Payment</h3>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
                        <input 
                            type="number"
                            className="input-field" 
                            placeholder={`Enter Paid Amount (Max: ${order.balanceDue.toFixed(2)})`}
                            value={paidAmount}
                            onChange={e => setPaidAmount(Math.min(parseFloat(e.target.value) || 0, order.balanceDue))}
                            style={{ flex: 1 }}
                        />
                        <button onClick={handlePayment} className="button-primary" style={{ flex: 1, padding: '0.75rem 0' }}>Record Payment</button>
                        <button onClick={handleClearBalance} className="button-success" style={{ flex: 1, padding: '0.75rem 0', backgroundColor: '#84cc16' }}>Clear Full Balance</button>
                    </div>
                </div>
            )}


            <h3 className="section-subtitle">Items for Delivery (₹{order.totalPrice.toFixed(2)})</h3>
            <table className="order-table" style={{width: '100%'}}>
                <thead>
                    <tr style={{ backgroundColor: '#f1f5f9' }}>
                        <th>Item</th>
                        <th style={{ textAlign: 'right' }}>Rate</th>
                        <th style={{ textAlign: 'center' }}>Quantity</th>
                        <th style={{ textAlign: 'right' }}>Total</th>
                    </tr>
                </thead>
                <tbody>
                    {order.items.map((item, index) => (
                        <tr key={index}>
                            <td>{item.name}</td>
                            <td style={{ textAlign: 'right' }}>₹{item.rateAtTimeOfOrder.toFixed(2)}</td>
                            <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                            <td style={{ textAlign: 'right' }}>₹{(item.rateAtTimeOfOrder * item.quantity).toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

// ====================================================================================
// --- 3. Credit/Pending Tab (NEW FEATURE) ---
// ====================================================================================

function CreditPendingTab({ customerOrders, fetchData, showNotification }) {
    const pendingOrders = useMemo(() => {
        return customerOrders.filter(o => o.balanceDue > 0);
    }, [customerOrders]);

    // Group by customer to show total debt per person
    const customerDebtSummary = useMemo(() => {
        return pendingOrders.reduce((acc, order) => {
            const key = order.customerPhone;
            if (!acc[key]) {
                acc[key] = {
                    customerName: order.customerName,
                    customerPhone: order.customerPhone,
                    totalDebt: 0,
                    orderCount: 0,
                    oldestOrderDate: order.orderDate,
                };
            }
            acc[key].totalDebt += order.balanceDue;
            acc[key].orderCount++;
            if (new Date(order.orderDate) < new Date(acc[key].oldestOrderDate)) {
                 acc[key].oldestOrderDate = order.orderDate;
            }
            return acc;
        }, {});
    }, [pendingOrders]);
    
    // Convert summary to an array for rendering
    const debtList = Object.values(customerDebtSummary).sort((a, b) => b.totalDebt - a.totalDebt);

    const handleClearCustomerBalance = (customerPhone, customerName) => {
         if (window.confirm(`Are you sure you want to clear ALL pending balances for ${customerName}? This action cannot be undone.`)) {
             simulatedOrders = simulatedOrders.map(order => {
                 if (order.customerPhone === customerPhone && order.balanceDue > 0) {
                     return { 
                         ...order, 
                         amountPaid: order.totalPrice, 
                         balanceDue: 0,
                         deliveryStatus: order.deliveryStatus === 'Yet to Deliver' ? 'Delivered' : order.deliveryStatus
                     };
                 }
                 return order;
             });
             showNotification(`Successfully cleared all pending balances for ${customerName}!`, 'success');
             fetchData();
         }
    };

    if (pendingOrders.length === 0) {
        return (
            <div className="card">
                <h2 className="card-title">Credit / Pending Payments</h2>
                <p className="empty-state" style={{ color: '#059669' }}>🎉 All customer balances are currently settled!</p>
            </div>
        );
    }

    return (
        <div className="card">
            <h2 className="card-title">Credit / Pending Payments ({debtList.length} Customers)</h2>
            <p style={{ marginBottom: '1.5rem', color: '#b91c1c' }}>* Alert 🚨 means the oldest pending balance is **{CREDIT_ALERT_DAYS} days or more**.</p>
            
            <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                <table className="order-table">
                    <thead>
                        <tr style={{ backgroundColor: '#f1f5f9' }}>
                            <th>Customer</th>
                            <th style={{ textAlign: 'center' }}>Pending Orders</th>
                            <th>Oldest Order Date</th>
                            <th style={{ textAlign: 'right' }}>Total Debt</th>
                            <th style={{ textAlign: 'center' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {debtList.map(debt => {
                             const oldestDate = new Date(debt.oldestOrderDate);
                             const diffTime = Math.abs(new Date() - oldestDate);
                             const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                             const isAlert = diffDays >= CREDIT_ALERT_DAYS;

                            return (
                                <tr key={debt.customerPhone} style={{ backgroundColor: isAlert ? '#fee2e2' : 'inherit' }}>
                                    <td style={{ fontWeight: 'bold' }}>
                                        {debt.customerName} {isAlert && '🚨'}
                                        <div style={{ fontSize: '0.8rem', fontWeight: 'normal', color: '#64748b' }}>{debt.customerPhone}</div>
                                    </td>
                                    <td style={{ textAlign: 'center' }}>{debt.orderCount}</td>
                                    <td>{oldestDate.toLocaleDateString()}</td>
                                    <td style={{ textAlign: 'right', fontWeight: 'bold', color: isAlert ? '#991b1b' : '#b91c1c' }}>
                                        ₹{debt.totalDebt.toFixed(2)}
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <button 
                                            onClick={() => handleClearCustomerBalance(debt.customerPhone, debt.customerName)} 
                                            className="button-success button-small"
                                            style={{ backgroundColor: '#dc2626' }}
                                        >
                                            Clear All
                                        </button>
                                    </td>
                                </tr>
                            )})}
                    </tbody>
                </table>
            </div>
            
            <h3 className="section-subtitle" style={{marginTop: '2rem'}}>Orders with Pending Balance</h3>
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                 <table className="order-table">
                    <thead>
                        <tr>
                            <th>Customer</th>
                            <th>Order Date</th>
                            <th style={{ textAlign: 'right' }}>Total Price</th>
                            <th style={{ textAlign: 'right' }}>Balance Due</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pendingOrders.map(order => (
                            <tr key={order._id}>
                                <td>{order.customerName}</td>
                                <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                                <td style={{ textAlign: 'right' }}>₹{order.totalPrice.toFixed(2)}</td>
                                <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#b91c1c' }}>₹{order.balanceDue.toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}


// ====================================================================================
// --- 4. Bulk Supplies Tab (Supplier Payment Tracking) ---
// ====================================================================================

function BulkSuppliesTab({ traderId, allBulkSupplies, fetchData, showNotification }) {
    const [supplierName, setSupplierName] = useState('');
    const [supplyItem, setSupplyItem] = useState('');
    const [quantity, setQuantity] = useState('');
    const [price, setPrice] = useState('');
    const [paymentStatus, setPaymentStatus] = useState('Pending');
    const [isMarkingPaid, setIsMarkingPaid] = useState(false);
    const [selectedSupply, setSelectedSupply] = useState(null);
    const [proofId, setProofId] = useState('');
    const [proofType, setProofType] = useState('Cheque');

    const handleBulkSupplyOrder = () => {
        if (!supplierName || !supplyItem || !quantity || !price) {
            showNotification('Please fill in all fields to place a bulk supply order.', 'error');
            return;
        }

        const newSupply = {
            _id: `supp${simulatedBulkSupplies.length + 1}`,
            traderId,
            supplierName,
            supplyItem,
            quantity: parseFloat(quantity),
            price: parseFloat(price),
            paymentStatus,
            paymentProof: paymentStatus === 'Paid' ? `Manual: ${new Date().toLocaleDateString()}` : null,
            orderDate: new Date().toISOString()
        };

        simulatedBulkSupplies.push(newSupply);
        
        showNotification(`Bulk supply from ${supplierName} ordered and saved!`);
        // Reset form
        setSupplierName('');
        setSupplyItem('');
        setQuantity('');
        setPrice('');
        setPaymentStatus('Pending');
        fetchData();
    };

    const handleMarkAsPaid = () => {
        if (!proofId || !selectedSupply) {
            showNotification('Please enter the Cheque/Transaction ID.', 'error');
            return;
        }

        const supplyIndex = simulatedBulkSupplies.findIndex(s => s._id === selectedSupply._id);
        if (supplyIndex !== -1) {
            simulatedBulkSupplies[supplyIndex].paymentStatus = 'Paid';
            simulatedBulkSupplies[supplyIndex].paymentProof = `${proofType} No: ${proofId}`;
            simulatedBulkSupplies[supplyIndex].paymentDate = new Date().toISOString();

            showNotification(`Payment for ${selectedSupply.supplyItem} marked as Paid with ${proofType} No. ${proofId}`);
            setIsMarkingPaid(false);
            setSelectedSupply(null);
            setProofId('');
            fetchData();
        }
    };
    
    // Total pending amount TO suppliers
    const totalPendingSupplierPayment = allBulkSupplies.reduce((sum, supply) => {
        return sum + (supply.paymentStatus === 'Pending' ? supply.price : 0);
    }, 0);


    if (isMarkingPaid) {
        return (
            <div className="card">
                <h2 className="card-title">Mark Payment as Paid</h2>
                <p>Confirming payment for: **{selectedSupply.supplierName}** ({selectedSupply.supplyItem}) - **₹{selectedSupply.price.toFixed(2)}**</p>

                <div style={{ margin: '1.5rem 0', padding: '1rem', border: '1px solid #fecaca', borderRadius: '0.5rem', backgroundColor: '#fff7ed' }}>
                    <div style={{ marginBottom: '1rem' }}>
                        <label className="label">Proof Type:</label>
                        <select className="input-field" value={proofType} onChange={e => setProofType(e.target.value)}>
                            <option value="Cheque">Cheque</option>
                            <option value="Transaction">Transaction ID</option>
                        </select>
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label className="label">{proofType} Number/ID:</label>
                        <input 
                            className="input-field" 
                            placeholder={`${proofType} Number or ID`}
                            value={proofId} 
                            onChange={e => setProofId(e.target.value)} 
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                        <button onClick={() => setIsMarkingPaid(false)} className="button-secondary" style={{ flex: 1 }}>Cancel</button>
                        <button onClick={handleMarkAsPaid} className="button-success" style={{ flex: 2 }}>Confirm Payment & Update</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="card">
            <h2 className="card-title">Bulk Supplies Management</h2>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', padding: '0.75rem', border: '1px solid #99f6e4', borderRadius: '0.5rem', backgroundColor: '#ccfbf1' }}>
                <p style={{ fontWeight: '600', margin: 0, color: '#0f766e' }}>Total Pending Supplier Payment:</p>
                <p style={{ fontWeight: 'bold', margin: 0, fontSize: '1.25rem', color: '#0f766e' }}>₹{totalPendingSupplierPayment.toFixed(2)}</p>
            </div>

            {/* Input Form */}
            <div style={{ padding: '1.5rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', marginBottom: '2rem' }}>
                <h3 className="section-subtitle">Place New Supplier Order</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <input className="input-field" placeholder="Supplier Name" value={supplierName} onChange={e => setSupplierName(e.target.value)} />
                    <input className="input-field" placeholder="Item Name (e.g., Rice 25kg)" value={supplyItem} onChange={e => setSupplyItem(e.target.value)} />
                    <input className="input-field" type="number" placeholder="Quantity" value={quantity} onChange={e => setQuantity(e.target.value)} />
                    <input className="input-field" type="number" placeholder="Total Price (₹)" value={price} onChange={e => setPrice(e.target.value)} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    <label style={{ fontWeight: '600', color: '#334155' }}>Payment Status:</label>
                    <select className="input-field" style={{ width: '150px' }} value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)}>
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                    </select>
                </div>
                <button onClick={handleBulkSupplyOrder} className="button-primary" style={{ width: '100%' }}>
                    Place Bulk Order
                </button>
            </div>

            {/* Order History Display */}
            <h3 className="section-subtitle">Order History ({allBulkSupplies.length})</h3>
            {allBulkSupplies.length === 0 ? <p className="empty-state">No bulk supplies ordered yet.</p> : (
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    <table className="order-table">
                        <thead>
                            <tr style={{ backgroundColor: '#f1f5f9' }}>
                                <th>Date</th>
                                <th>Supplier / Item</th>
                                <th style={{ textAlign: 'center' }}>Qty</th>
                                <th style={{ textAlign: 'right' }}>Price (₹)</th>
                                <th style={{ textAlign: 'center' }}>Status</th>
                                <th style={{ textAlign: 'center' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {allBulkSupplies.map(supply => (
                                <tr key={supply._id}>
                                    <td>{new Date(supply.orderDate).toLocaleDateString()}</td>
                                    <td>{supply.supplierName} / {supply.supplyItem}</td>
                                    <td style={{ textAlign: 'center' }}>{supply.quantity}</td>
                                    <td style={{ textAlign: 'right' }}>{supply.price.toFixed(2)}</td>
                                    <td style={{ textAlign: 'center', color: supply.paymentStatus === 'Pending' ? '#ef4444' : '#059669', fontWeight: 'bold' }}>
                                        {supply.paymentStatus}
                                        {supply.paymentProof && <div style={{fontSize: '0.7rem', fontWeight: 'normal', color: '#64748b', marginTop: '3px'}}>{supply.paymentProof}</div>}
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        {supply.paymentStatus === 'Pending' && (
                                            <button 
                                                onClick={() => { setSelectedSupply(supply); setIsMarkingPaid(true); }} 
                                                className="button-success button-small"
                                            >
                                                Mark Paid
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}


// ====================================================================================
// --- 5. Inventory Tab (Mock Stock Levels) ---
// ====================================================================================

function InventoryTab({ items }) {
    const mockInventory = useMemo(() => {
        return items.map(item => ({
            ...item,
            stock: item._id === 's1' ? 1 : 5
        }));
    }, [items]);

    return (
        <div className="card">
            <h2 className="card-title">Inventory Stock (Mock Data)</h2>
            <p style={{ marginBottom: '1rem', color: '#64748b' }}>Current stock based on the standard catalog items. (This is a simplified view.)</p>
            <div style={{ maxHeight: '700px', overflowY: 'auto' }}>
                <table className="order-table">
                    <thead>
                        <tr style={{ backgroundColor: '#f1f5f9' }}>
                            <th>Product</th>
                            <th>Details</th>
                            <th style={{ textAlign: 'center' }}>Rate</th>
                            <th style={{ textAlign: 'center' }}>Stock Level</th>
                        </tr>
                    </thead>
                    <tbody>
                        {mockInventory.map(item => (
                            <tr key={item._id}>
                                <td style={{ fontWeight: 'bold' }}>{item.name}</td>
                                <td style={{ fontSize: '0.9rem', color: '#64748b' }}>
                                    {item.brand ? `Brand: ${item.brand}` : ''} {item.weight ? `/ Pack: ${item.weight}` : ''}
                                </td>
                                <td style={{ textAlign: 'center' }}>₹{item.rate.toFixed(2)}</td>
                                <td style={{ textAlign: 'center', fontWeight: 'bold', color: item.stock < 3 ? '#ef4444' : '#10b981' }}>
                                    {item.stock} {item.stock < 3 ? '🚨 LOW' : ''}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}