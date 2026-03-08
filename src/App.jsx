import { useState, useEffect, useRef } from "react";
import { db } from "./firebase";
import {
  doc, getDoc, setDoc, onSnapshot, collection, getDocs
} from "firebase/firestore";

// ─── Firebase DB Helpers ───────────────────────────────────────────────────────
// 所有資料存在 Firestore 的 "app" collection 下的三個 document：
//   app/items   → 品項陣列
//   app/users   → 帳號陣列
//   app/logs    → 操作紀錄陣列

async function fbGet(docName) {
  try {
    const snap = await getDoc(doc(db, "app", docName));
    return snap.exists() ? snap.data().value : null;
  } catch (e) { console.error("fbGet", e); return null; }
}

async function fbSet(docName, value) {
  try {
    await setDoc(doc(db, "app", docName), { value });
  } catch (e) { console.error("fbSet", e); }
}

// 即時監聽某個 document 的變化（多人協作核心）
function fbListen(docName, callback) {
  return onSnapshot(doc(db, "app", docName), (snap) => {
    if (snap.exists()) callback(snap.data().value);
  });
}

// ─── Default Data ─────────────────────────────────────────────────────────────
const DEFAULT_USERS = [
  { id: "u1", name: "管理員", account: "admin", password: "admin123", role: "admin", avatar: "👑" },
  { id: "u2", name: "王小明", account: "ming",  password: "ming123",  role: "staff", avatar: "🧑" },
  { id: "u3", name: "林美華", account: "hua",   password: "hua123",   role: "staff", avatar: "👩" },
];

const DEFAULT_ITEMS = [
  { id: "i1", name: "A4 影印紙",   category: "文具",   qty: 12, unit: "包", minQty: 3,  icon: "📄", image: null, note: "每包500張" },
  { id: "i2", name: "原子筆（藍）",category: "文具",   qty: 30, unit: "支", minQty: 10, icon: "✏️", image: null, note: "" },
  { id: "i3", name: "訂書針",      category: "文具",   qty: 5,  unit: "盒", minQty: 2,  icon: "📎", image: null, note: "" },
  { id: "i4", name: "咖啡包",      category: "茶水間", qty: 40, unit: "包", minQty: 10, icon: "☕", image: null, note: "一人每週3包" },
  { id: "i5", name: "衛生紙",      category: "清潔",   qty: 8,  unit: "捲", minQty: 5,  icon: "🧻", image: null, note: "" },
  { id: "i6", name: "洗手乳",      category: "清潔",   qty: 2,  unit: "瓶", minQty: 1,  icon: "🧴", image: null, note: "" },
];

const CATEGORIES = ["全部", "文具", "茶水間", "清潔", "電腦耗材", "其他"];

// ─── Utility ──────────────────────────────────────────────────────────────────
function genId()  { return Math.random().toString(36).slice(2, 9); }
function timeStr(){ return new Date().toLocaleString("zh-TW", { hour12: false }); }

function compressImage(dataUrl, maxSize = 600, quality = 0.75) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        if (width > height) { height = Math.round(height * maxSize / width); width = maxSize; }
        else                { width  = Math.round(width * maxSize / height); height = maxSize; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.src = dataUrl;
  });
}

function getBase64Size(b64) { return Math.round((b64.length * 3) / 4 / 1024); }

// ─── Shared Styles ────────────────────────────────────────────────────────────
const inputStyle = {
  background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 10, padding: "12px 16px", color: "#fff", fontSize: 14,
  outline: "none", fontFamily: "inherit",
};
const btnPrimaryStyle = {
  background: "linear-gradient(90deg,#4f8ef7,#845ef7)", border: "none",
  borderRadius: 10, padding: "13px", color: "#fff", fontSize: 15,
  fontWeight: 700, cursor: "pointer", letterSpacing: 1,
};
const formInput = {
  background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 8, padding: "10px 12px", color: "#fff", fontSize: 14, fontFamily: "inherit",
};
const labelStyle = { color: "rgba(255,255,255,0.5)", fontSize: 12, display: "flex", flexDirection: "column", gap: 5 };
const iconBtn = {
  background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 9, padding: "7px 10px", cursor: "pointer", fontSize: 16,
};
const adjBtn = (color) => ({
  background: color + "22", border: `1px solid ${color}55`, color,
  borderRadius: 8, padding: "6px 10px", fontSize: 16, cursor: "pointer",
  fontFamily: "inherit", transition: "background .15s",
});

// ─── Small Components ─────────────────────────────────────────────────────────
function Avatar({ user, size = 36 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: "linear-gradient(135deg,#4f8ef7,#845ef7)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.45, flexShrink: 0, border: "2px solid rgba(255,255,255,0.2)",
    }}>{user?.avatar || "👤"}</div>
  );
}

function Badge({ children, color = "#4f8ef7" }) {
  return (
    <span style={{
      background: color + "22", color, border: `1px solid ${color}44`,
      borderRadius: 20, padding: "2px 10px", fontSize: 12, fontWeight: 600,
    }}>{children}</span>
  );
}

function LowStockDot({ show }) {
  if (!show) return null;
  return <span style={{
    display: "inline-block", width: 8, height: 8, borderRadius: "50%",
    background: "#ff6b6b", marginLeft: 6, boxShadow: "0 0 6px #ff6b6b",
  }} />;
}

// ─── Login Screen ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [acc, setAcc]     = useState("");
  const [pw, setPw]       = useState("");
  const [err, setErr]     = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fbGet("users").then(u => {
      setUsers(u || DEFAULT_USERS);
      setLoading(false);
    });
  }, []);

  const doLogin = () => {
    const u = users.find(x => x.account === acc && x.password === pw);
    if (u) { onLogin(u); setErr(""); }
    else setErr("帳號或密碼錯誤");
  };

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(135deg,#0f0c29,#302b63,#24243e)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'Noto Sans TC', sans-serif",
    }}>
      <div style={{
        background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.12)", borderRadius: 24,
        padding: "48px 40px", width: 360, boxShadow: "0 32px 80px rgba(0,0,0,0.5)",
      }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 52, marginBottom: 8 }}>📦</div>
          <h1 style={{ color: "#fff", margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: 2 }}>消耗品管理系統</h1>
          <p style={{ color: "rgba(255,255,255,0.4)", margin: "6px 0 0", fontSize: 13 }}>Consumables Manager</p>
        </div>
        {loading ? (
          <p style={{ color: "rgba(255,255,255,0.4)", textAlign: "center", fontSize: 14 }}>連線中…</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <input placeholder="帳號" value={acc} onChange={e => setAcc(e.target.value)}
              onKeyDown={e => e.key === "Enter" && doLogin()} style={inputStyle} />
            <input type="password" placeholder="密碼" value={pw} onChange={e => setPw(e.target.value)}
              onKeyDown={e => e.key === "Enter" && doLogin()} style={inputStyle} />
            {err && <p style={{ color: "#ff6b6b", margin: 0, fontSize: 13, textAlign: "center" }}>{err}</p>}
            <button onClick={doLogin} style={btnPrimaryStyle}>登入</button>
          </div>
        )}
        <div style={{ marginTop: 24, padding: 14, background: "rgba(255,255,255,0.03)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, margin: 0, lineHeight: 1.8 }}>
            預設帳號：<br />
            🔑 admin / admin123（管理員）<br />
            👤 ming / ming123（員工）
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Item Card ────────────────────────────────────────────────────────────────
function ItemCard({ item, onAdjust, onEdit, onDelete, isAdmin }) {
  const low = item.qty <= item.minQty;
  const [delta, setDelta] = useState(1);

  return (
    <div style={{
      background: "rgba(255,255,255,0.04)",
      border: `1px solid ${low ? "rgba(255,107,107,0.35)" : "rgba(255,255,255,0.08)"}`,
      borderRadius: 16, padding: 18, transition: "transform .15s, box-shadow .15s",
      boxShadow: low ? "0 0 18px rgba(255,107,107,0.12)" : "none",
      position: "relative", overflow: "hidden",
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.3)"; }}
      onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = low ? "0 0 18px rgba(255,107,107,0.12)" : "none"; }}
    >
      {low && (
        <div style={{
          position: "absolute", top: 0, right: 0, background: "#ff6b6b",
          color: "#fff", fontSize: 10, fontWeight: 700, padding: "3px 10px",
          borderBottomLeftRadius: 8,
        }}>庫存不足</div>
      )}
      <div style={{
        width: "100%", height: 90, borderRadius: 10, marginBottom: 12,
        background: "rgba(255,255,255,0.06)", display: "flex", alignItems: "center",
        justifyContent: "center", fontSize: 44, overflow: "hidden",
      }}>
        {item.image
          ? <img src={item.image} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : item.icon}
      </div>
      <div style={{ marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>{item.name}</span>
          <LowStockDot show={low} />
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 5, flexWrap: "wrap" }}>
          <Badge color="#4f8ef7">{item.category}</Badge>
          {item.note && <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, alignSelf: "center" }}>{item.note}</span>}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 4, margin: "10px 0", color: low ? "#ff6b6b" : "#a8c8ff" }}>
        <span style={{ fontSize: 32, fontWeight: 800 }}>{item.qty}</span>
        <span style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>{item.unit}</span>
        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)", marginLeft: 4 }}>最低 {item.minQty}</span>
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <button onClick={() => onAdjust(item.id, -delta)} style={adjBtn("#ff6b6b")}>－</button>
        <input
          type="number" min="1" value={delta}
          onChange={e => setDelta(Math.max(1, parseInt(e.target.value) || 1))}
          style={{
            width: 44, textAlign: "center", background: "rgba(255,255,255,0.07)",
            border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8,
            color: "#fff", padding: "6px 4px", fontSize: 14, fontFamily: "inherit",
          }}
        />
        <button onClick={() => onAdjust(item.id, delta)} style={adjBtn("#4f8ef7")}>＋</button>
        {isAdmin && (
          <>
            <button onClick={() => onEdit(item)} style={{ ...adjBtn("#845ef7"), marginLeft: "auto" }}>✏️</button>
            <button onClick={() => onDelete(item.id)} style={adjBtn("#888")}>🗑️</button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Item Form Modal ──────────────────────────────────────────────────────────
function ItemModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || {
    name: "", category: "文具", qty: 0, unit: "個", minQty: 1, icon: "📦", image: null, note: "",
  });
  const [compressing, setCompressing] = useState(false);
  const [imgInfo, setImgInfo]         = useState(null);
  const fileRef = useRef();
  const ICONS = ["📦","📄","✏️","📎","☕","🧻","🧴","💊","🖨️","💡","🔋","🗂️","🖊️","📐","🗑️","🔑","📱","🖥️"];

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCompressing(true); setImgInfo(null);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const original     = ev.target.result;
      const originalKB   = getBase64Size(original);
      const compressed   = await compressImage(original);
      const compressedKB = getBase64Size(compressed);
      setForm(f => ({ ...f, image: compressed }));
      setImgInfo({ originalKB, compressedKB, saved: originalKB - compressedKB });
      setCompressing(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16,
    }}>
      <div style={{
        background: "#1a1a2e", border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 20, padding: 28, width: "100%", maxWidth: 440,
        maxHeight: "90vh", overflowY: "auto", color: "#fff", fontFamily: "inherit",
      }}>
        <h2 style={{ margin: "0 0 20px", fontSize: 18 }}>{item ? "編輯項目" : "新增項目"}</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={labelStyle}>品項名稱
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} style={formInput} />
          </label>
          <div style={{ display: "flex", gap: 10 }}>
            <label style={{ ...labelStyle, flex: 1 }}>分類
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={formInput}>
                {CATEGORIES.filter(c => c !== "全部").map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label style={{ ...labelStyle, flex: 1 }}>單位
              <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} style={formInput} />
            </label>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <label style={{ ...labelStyle, flex: 1 }}>數量
              <input type="number" value={form.qty} onChange={e => setForm(f => ({ ...f, qty: parseInt(e.target.value) || 0 }))} style={formInput} />
            </label>
            <label style={{ ...labelStyle, flex: 1 }}>最低庫存
              <input type="number" value={form.minQty} onChange={e => setForm(f => ({ ...f, minQty: parseInt(e.target.value) || 1 }))} style={formInput} />
            </label>
          </div>
          <label style={labelStyle}>備註
            <input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} style={formInput} />
          </label>
          <div>
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, margin: "0 0 8px" }}>選擇圖示</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {ICONS.map(ic => (
                <button key={ic} onClick={() => setForm(f => ({ ...f, icon: ic, image: null }))} style={{
                  fontSize: 24, padding: 6, borderRadius: 8, cursor: "pointer",
                  background: form.icon === ic && !form.image ? "rgba(79,142,247,0.3)" : "rgba(255,255,255,0.05)",
                  border:     form.icon === ic && !form.image ? "1px solid #4f8ef7"     : "1px solid rgba(255,255,255,0.08)",
                }}>{ic}</button>
              ))}
            </div>
          </div>
          <div>
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, margin: "0 0 8px" }}>或上傳照片（自動壓縮）</p>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
            <button onClick={() => fileRef.current.click()} disabled={compressing} style={{
              background: "rgba(255,255,255,0.06)", border: "1px dashed rgba(255,255,255,0.2)",
              borderRadius: 10, padding: "10px 18px",
              color: compressing ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.6)",
              cursor: compressing ? "not-allowed" : "pointer", fontSize: 13,
            }}>
              {compressing ? "⏳ 壓縮中…" : "📷 選擇照片"}
            </button>
            {imgInfo && (
              <div style={{
                marginTop: 6, background: "rgba(76,175,80,0.1)", border: "1px solid rgba(76,175,80,0.25)",
                borderRadius: 8, padding: "6px 10px",
              }}>
                <span style={{ fontSize: 12, color: "#4caf50" }}>
                  ✅ {imgInfo.originalKB} KB → {imgInfo.compressedKB} KB
                  {imgInfo.saved > 0 && <span style={{ marginLeft: 4, color: "#81c784" }}>（節省 {imgInfo.saved} KB）</span>}
                </span>
              </div>
            )}
            {form.image && (
              <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
                <img src={form.image} alt="" style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 8 }} />
                <div>
                  <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, marginBottom: 4 }}>
                    {imgInfo ? `${imgInfo.compressedKB} KB` : `${getBase64Size(form.image)} KB`}
                  </div>
                  <button onClick={() => { setForm(f => ({ ...f, image: null })); setImgInfo(null); }}
                    style={{ color: "#ff6b6b", background: "none", border: "none", cursor: "pointer", fontSize: 13, padding: 0 }}>
                    移除照片
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          <button onClick={onClose} style={{
            flex: 1, padding: 12, borderRadius: 10, background: "rgba(255,255,255,0.07)",
            border: "1px solid rgba(255,255,255,0.1)", color: "#fff", cursor: "pointer", fontSize: 14,
          }}>取消</button>
          <button onClick={() => { if (form.name.trim()) onSave(form); }} style={{ ...btnPrimaryStyle, flex: 2, padding: 12 }}>
            {item ? "儲存變更" : "新增項目"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Log Panel ────────────────────────────────────────────────────────────────
function LogPanel({ logs, onClose }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16,
    }}>
      <div style={{
        background: "#1a1a2e", border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 20, padding: 24, width: "100%", maxWidth: 500,
        maxHeight: "80vh", display: "flex", flexDirection: "column", fontFamily: "inherit",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ color: "#fff", margin: 0, fontSize: 16 }}>📋 操作紀錄</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 20 }}>✕</button>
        </div>
        <div style={{ overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          {logs.length === 0 && <p style={{ color: "rgba(255,255,255,0.3)", textAlign: "center" }}>尚無紀錄</p>}
          {[...logs].reverse().map(log => (
            <div key={log.id} style={{
              background: "rgba(255,255,255,0.04)", borderRadius: 10,
              padding: "10px 14px", border: "1px solid rgba(255,255,255,0.06)",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: "#fff", fontSize: 14 }}>{log.msg}</span>
                {log.delta !== 0 && <Badge color={log.delta > 0 ? "#4caf50" : "#ff6b6b"}>{log.delta > 0 ? `+${log.delta}` : log.delta}</Badge>}
              </div>
              <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 11, marginTop: 4 }}>{log.user} · {log.time}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── User Management Modal ────────────────────────────────────────────────────
function UserModal({ users, onSave, onClose }) {
  const [list, setList] = useState(users.map(u => ({ ...u })));
  const AVATARS = ["👑","🧑","👩","👨","🧑‍💼","👩‍💼","👨‍💼","🧑‍🔧","👩‍🔧","😊"];

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16,
    }}>
      <div style={{
        background: "#1a1a2e", border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 20, padding: 24, width: "100%", maxWidth: 560,
        maxHeight: "85vh", display: "flex", flexDirection: "column", fontFamily: "inherit",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ color: "#fff", margin: 0, fontSize: 16 }}>👥 帳號管理</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 20 }}>✕</button>
        </div>
        <div style={{ overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
          {list.map(u => (
            <div key={u.id} style={{
              background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 12, padding: 12,
            }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <select value={u.avatar} onChange={e => setList(l => l.map(x => x.id === u.id ? { ...x, avatar: e.target.value } : x))}
                  style={{ ...formInput, width: 55, fontSize: 18, padding: "6px 4px", textAlign: "center" }}>
                  {AVATARS.map(a => <option key={a}>{a}</option>)}
                </select>
                <input placeholder="姓名" value={u.name}
                  onChange={e => setList(l => l.map(x => x.id === u.id ? { ...x, name: e.target.value } : x))}
                  style={{ ...formInput, flex: "1 1 80px", minWidth: 80 }} />
                <input placeholder="帳號" value={u.account}
                  onChange={e => setList(l => l.map(x => x.id === u.id ? { ...x, account: e.target.value } : x))}
                  style={{ ...formInput, flex: "1 1 80px", minWidth: 80 }} />
                <input placeholder="密碼" value={u.password}
                  onChange={e => setList(l => l.map(x => x.id === u.id ? { ...x, password: e.target.value } : x))}
                  style={{ ...formInput, flex: "1 1 80px", minWidth: 80 }} />
                <select value={u.role}
                  onChange={e => setList(l => l.map(x => x.id === u.id ? { ...x, role: e.target.value } : x))}
                  style={{ ...formInput, width: 90 }}>
                  <option value="admin">管理員</option>
                  <option value="staff">員工</option>
                </select>
                <button onClick={() => setList(l => l.filter(x => x.id !== u.id))}
                  style={{ background: "none", border: "none", color: "#ff6b6b", cursor: "pointer", fontSize: 18 }}>🗑️</button>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button onClick={() => setList(l => [...l, { id: genId(), name: "新員工", account: "user" + genId().slice(0,3), password: "pass123", role: "staff", avatar: "🧑" }])}
            style={{
              flex: 1, padding: 11, borderRadius: 10, background: "rgba(79,142,247,0.15)",
              border: "1px solid rgba(79,142,247,0.3)", color: "#4f8ef7", cursor: "pointer", fontSize: 14,
            }}>＋ 新增帳號</button>
          <button onClick={() => onSave(list)} style={{ ...btnPrimaryStyle, flex: 2, padding: 11 }}>儲存所有帳號</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser]         = useState(null);
  const [items, setItems]       = useState([]);
  const [users, setUsers]       = useState([]);
  const [logs, setLogs]         = useState([]);
  const [cat, setCat]           = useState("全部");
  const [search, setSearch]     = useState("");
  const [modal, setModal]       = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [loaded, setLoaded]     = useState(false);
  const [syncMsg, setSyncMsg]   = useState("");

  // ── 初始化：從 Firebase 載入，若無資料則寫入預設值 ──────────────────────────
  useEffect(() => {
    const init = async () => {
      const [fbItems, fbUsers, fbLogs] = await Promise.all([
        fbGet("items"), fbGet("users"), fbGet("logs"),
      ]);
      // 第一次使用時寫入預設資料
      if (!fbItems) await fbSet("items", DEFAULT_ITEMS);
      if (!fbUsers) await fbSet("users", DEFAULT_USERS);
      if (!fbLogs)  await fbSet("logs",  []);
      setItems(fbItems || DEFAULT_ITEMS);
      setUsers(fbUsers || DEFAULT_USERS);
      setLogs(fbLogs   || []);
      setLoaded(true);
    };
    init();
  }, []);

  // ── 即時同步：監聽 Firebase 變化，自動更新畫面（多人協作） ─────────────────
  useEffect(() => {
    if (!loaded) return;
    const unsubItems = fbListen("items", (v) => { setItems(v); showSync("🔄 庫存已同步"); });
    const unsubLogs  = fbListen("logs",  (v) => setLogs(v));
    const unsubUsers = fbListen("users", (v) => setUsers(v));
    return () => { unsubItems(); unsubLogs(); unsubUsers(); };
  }, [loaded]);

  const showSync = (msg) => {
    setSyncMsg(msg);
    setTimeout(() => setSyncMsg(""), 2000);
  };

  // ── 儲存函式 ──────────────────────────────────────────────────────────────────
  const saveItems = async (newItems) => {
    setItems(newItems);
    await fbSet("items", newItems);
  };

  const addLog = async (msg, delta, currentLogs) => {
    const entry   = { id: genId(), msg, delta, user: user.name, time: timeStr() };
    const updated = [...currentLogs, entry].slice(-300);
    setLogs(updated);
    await fbSet("logs", updated);
    return updated;
  };

  const handleAdjust = async (id, delta) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    const newQty  = Math.max(0, item.qty + delta);
    const newItems = items.map(i => i.id === id ? { ...i, qty: newQty } : i);
    await saveItems(newItems);
    await addLog(`${item.name}：${item.qty} → ${newQty}`, delta, logs);
  };

  const handleSaveItem = async (form) => {
    const newItems = editItem
      ? items.map(i => i.id === editItem.id ? { ...i, ...form } : i)
      : [...items, { ...form, id: genId() }];
    await saveItems(newItems);
    await addLog(editItem ? `編輯項目：${form.name}` : `新增項目：${form.name}`, 0, logs);
    setModal(null); setEditItem(null);
  };

  const handleDelete = async (id) => {
    const item = items.find(i => i.id === id);
    if (!window.confirm(`確定刪除「${item?.name}」？`)) return;
    await saveItems(items.filter(i => i.id !== id));
    await addLog(`刪除項目：${item.name}`, 0, logs);
  };

  const handleSaveUsers = async (newUsers) => {
    setUsers(newUsers);
    await fbSet("users", newUsers);
    setModal(null);
  };

  const filtered  = items.filter(i =>
    (cat === "全部" || i.category === cat) &&
    (i.name.includes(search) || i.category.includes(search))
  );
  const lowCount  = items.filter(i => i.qty <= i.minQty).length;

  // ── 畫面 ──────────────────────────────────────────────────────────────────────
  if (!loaded) return (
    <div style={{ minHeight: "100vh", background: "#0f0c29", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 16, fontFamily: "sans-serif" }}>連線 Firebase 中…</div>
    </div>
  );

  if (!user) return <LoginScreen onLogin={setUser} />;

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(160deg,#0f0c29 0%,#1a1a3e 50%,#0f0c29 100%)",
      fontFamily: "'Noto Sans TC', sans-serif", color: "#fff",
    }}>
      {/* 即時同步提示 */}
      {syncMsg && (
        <div style={{
          position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)",
          background: "rgba(79,142,247,0.9)", backdropFilter: "blur(10px)",
          borderRadius: 20, padding: "8px 20px", fontSize: 13, zIndex: 9999,
          color: "#fff", boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
        }}>{syncMsg}</div>
      )}

      {/* Header */}
      <div style={{
        background: "rgba(255,255,255,0.03)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "12px 20px",
        display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 100,
      }}>
        <span style={{ fontSize: 24 }}>📦</span>
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>消耗品管理</h1>
          <p style={{ margin: 0, fontSize: 11, color: "rgba(255,255,255,0.35)" }}>
            {items.length} 項 · 共 {items.reduce((s, i) => s + i.qty, 0)} 件
            {lowCount > 0 && <span style={{ color: "#ff6b6b", marginLeft: 6 }}>⚠️ {lowCount} 項低庫存</span>}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button onClick={() => setModal("log")} title="操作紀錄" style={iconBtn}>📋</button>
          {user.role === "admin" && (
            <>
              <button onClick={() => setModal("users")} title="帳號管理" style={iconBtn}>👥</button>
              <button onClick={() => { setEditItem(null); setModal("add"); }} style={{
                background: "linear-gradient(90deg,#4f8ef7,#845ef7)", border: "none",
                borderRadius: 10, padding: "8px 14px", color: "#fff", cursor: "pointer",
                fontSize: 13, fontWeight: 700,
              }}>＋ 新增</button>
            </>
          )}
          <div onClick={() => { if (window.confirm("確定登出？")) setUser(null); }}
            style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 6, padding: "4px 8px", borderRadius: 10, background: "rgba(255,255,255,0.05)" }}>
            <Avatar user={user} size={28} />
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>{user.name}</span>
          </div>
        </div>
      </div>

      {/* Search + Filter */}
      <div style={{ padding: "16px 20px 0" }}>
        <input
          placeholder="🔍 搜尋品項…" value={search} onChange={e => setSearch(e.target.value)}
          style={{ ...inputStyle, width: "100%", boxSizing: "border-box", marginBottom: 12, padding: "11px 16px" }}
        />
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCat(c)} style={{
              flexShrink: 0, padding: "7px 14px", borderRadius: 20, fontSize: 13,
              cursor: "pointer", border: "none", transition: "all .15s", fontFamily: "inherit",
              background: cat === c ? "linear-gradient(90deg,#4f8ef7,#845ef7)" : "rgba(255,255,255,0.07)",
              color: cat === c ? "#fff" : "rgba(255,255,255,0.55)",
            }}>{c}</button>
          ))}
        </div>
      </div>

      {/* Item Grid */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
        gap: 14, padding: 20,
      }}>
        {filtered.length === 0 && (
          <div style={{ gridColumn: "1/-1", textAlign: "center", color: "rgba(255,255,255,0.25)", padding: 60, fontSize: 14 }}>
            沒有找到符合的品項
          </div>
        )}
        {filtered.map(item => (
          <ItemCard key={item.id + item.qty} item={item}
            onAdjust={handleAdjust}
            onEdit={(it) => { setEditItem(it); setModal("edit"); }}
            onDelete={handleDelete}
            isAdmin={user.role === "admin"}
          />
        ))}
      </div>

      {/* Modals */}
      {(modal === "add" || modal === "edit") && (
        <ItemModal
          item={modal === "edit" ? editItem : null}
          onSave={handleSaveItem}
          onClose={() => { setModal(null); setEditItem(null); }}
        />
      )}
      {modal === "log"   && <LogPanel logs={logs} onClose={() => setModal(null)} />}
      {modal === "users" && <UserModal users={users} onSave={handleSaveUsers} onClose={() => setModal(null)} />}
    </div>
  );
}
