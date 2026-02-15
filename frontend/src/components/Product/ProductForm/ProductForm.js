import React, { useEffect, useState } from "react";
import "./ProductForm.css";

function ProductForm() {
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    description: "",
    category: "",
    brand: "",
    inStock: false,
    stockAmount: "",
    image: null,
    supplierId: "",
    supplierProductId: "",
    expireTrackingEnabled: false,
    expiryDate: "",
    expiryReminderDays: "",
  });
  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [supplierErr, setSupplierErr] = useState("");
  const [supplierProducts, setSupplierProducts] = useState([]);
  const [loadingSupplierProducts, setLoadingSupplierProducts] = useState(false);
  const [supplierProductsErr, setSupplierProductsErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setLoadingSuppliers(true);
        // Fetch users and filter by supplier role (admin-only endpoint ideally)
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const res = await fetch(`${(process.env.REACT_APP_API_URL || 'http://localhost:5000').replace(/\/$/, '')}/users`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Failed to load users');
        const data = await res.json();
        const list = Array.isArray(data)
          ? data.filter((u) => String(u?.role || '').toLowerCase() === 'supplier')
          : [];
        setSuppliers(list);
      } catch (e) {
        setSupplierErr(e.message || 'Could not load suppliers');
      } finally {
        setLoadingSuppliers(false);
      }
    })();
  }, []);

  // Load supplier products whenever a supplier is selected
  useEffect(() => {
    const supplierId = formData.supplierId;
    if (!supplierId) {
      setSupplierProducts([]);
      setSupplierProductsErr("");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setSupplierProductsErr("");
        setLoadingSupplierProducts(true);
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const res = await fetch(`${(process.env.REACT_APP_API_URL || 'http://localhost:5000').replace(/\/$/, '')}/supplier-products`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Failed to load supplier products');
        const data = await res.json();
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        const filtered = list.filter((p) => {
          const sid = p?.supplierId?._id || p?.supplierId;
          return String(sid) === String(supplierId);
        });
        setSupplierProducts(filtered);
      } catch (e) {
        if (!cancelled) setSupplierProductsErr(e.message || 'Could not load supplier products');
      } finally {
        if (!cancelled) setLoadingSupplierProducts(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [formData.supplierId]);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    if (name === "image") {
      setFormData((prev) => ({ ...prev, image: files[0] }));
      return;
    }

    if (type === "checkbox") {
      setFormData((prev) => {
        const next = { ...prev, [name]: checked };
        if (name === "expireTrackingEnabled" && !checked) {
          next.expiryDate = "";
          next.expiryReminderDays = "";
        }
        return next;
      });
      return;
    }

    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "supplierId") {
        next.supplierProductId = "";
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.image) return alert("Please select an image!");

    if (formData.inStock && (!formData.stockAmount || formData.stockAmount <= 0)) {
      return alert("Please enter a valid stock amount.");
    }

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      if (key === 'supplierId' && !formData[key]) return;
      if (key === 'supplierProductId' && !formData[key]) return;
      data.append(key, formData[key]);
    });

    try {
  const res = await fetch("http://localhost:5000/products", { method: "POST", body: data });
      const result = await res.json();
      if (res.ok) {
        alert("Product added successfully!");
        setFormData({
          name: "",
          price: "",
          description: "",
          category: "",
          brand: "",
          inStock: false,
          stockAmount: "",
          image: null,
          supplierId: "",
          supplierProductId: "",
          expireTrackingEnabled: false,
          expiryDate: "",
          expiryReminderDays: "",
        });
      } else alert(result.message);
    } catch (err) {
      console.error(err);
      alert("Something went wrong!");
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input type="text" name="name" placeholder="Name" value={formData.name} onChange={handleChange} required />
      <input type="number" name="price" placeholder="Price" value={formData.price} onChange={handleChange} required />
      <input type="text" name="description" placeholder="Description" value={formData.description} onChange={handleChange} required />
      <input type="text" name="category" placeholder="Category" value={formData.category} onChange={handleChange} required />
      <input type="text" name="brand" placeholder="Brand" value={formData.brand} onChange={handleChange} required />

      <label>
        <input type="checkbox" name="inStock" checked={formData.inStock} onChange={handleChange} />
        In Stock
      </label>

      {formData.inStock && (
        <input type="number" name="stockAmount" placeholder="Stock Amount" value={formData.stockAmount} onChange={handleChange} min="1" required />
      )}

      <fieldset className="expiry-fieldset">
        <legend>Expiration tracking (optional)</legend>
        <label>
          <input
            type="checkbox"
            name="expireTrackingEnabled"
            checked={formData.expireTrackingEnabled}
            onChange={handleChange}
          />
          Track expiry date for this product
        </label>
        {formData.expireTrackingEnabled && (
          <div className="expiry-controls">
            <input
              type="date"
              name="expiryDate"
              value={formData.expiryDate}
              onChange={handleChange}
              required
            />
            <input
              type="number"
              name="expiryReminderDays"
              min="0"
              placeholder="Reminder days"
              value={formData.expiryReminderDays}
              onChange={handleChange}
            />
          </div>
        )}
      </fieldset>

      <input type="file" name="image" accept="image/*" onChange={handleChange} required />
      <div>
        <label>Supplier (internal)</label>
        <select name="supplierId" value={formData.supplierId} onChange={handleChange} disabled={loadingSuppliers}>
          <option value="">-- No supplier selected --</option>
          {suppliers.map((s) => (
            <option key={s._id} value={s._id}>{s.name || s.email}</option>
          ))}
        </select>
        {!!supplierErr && <div className="muted" style={{ color: '#92400e' }}>{supplierErr}</div>}
      </div>
      {formData.supplierId && (
        <div>
          <label>Supplier Product (SKU)</label>
          <select
            name="supplierProductId"
            value={formData.supplierProductId || ""}
            onChange={handleChange}
            disabled={loadingSupplierProducts}
          >
            <option value="">-- Select supplier product --</option>
            {supplierProducts.map((sp) => (
              <option key={sp._id} value={sp._id}>
                {sp.name} — LKR {Number(sp.price || 0).toLocaleString('en-LK')}
              </option>
            ))}
          </select>
          {!!supplierProductsErr && <div className="muted" style={{ color: '#92400e' }}>{supplierProductsErr}</div>}
        </div>
      )}
      <button type="submit">Add Product</button>
    </form>
  );
}

export default ProductForm;
