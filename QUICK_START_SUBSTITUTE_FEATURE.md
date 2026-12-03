# Quick Start: Substitute Teacher Feature

## 🚀 3-Step Setup

### Step 1: Run Database Migration
```powershell
cd sms\backend
npx prisma migrate dev --name add_substitute_assignments
```

### Step 2: Restart Backend Server
```powershell
# Stop server (Ctrl+C if running)
npm run dev
```

### Step 3: Refresh Browser
- Press `Ctrl+Shift+R` (hard refresh)
- Or clear cache: `Ctrl+Shift+Delete`

---

## ✅ Ready to Use!

### **For Accountants:**
1. Login as ACCOUNTANT
2. Go to **Academic Management** → **Substitute Teachers**
3. Click **"Assign Substitute"**
4. Fill form and save

### **For Teachers (Substitutes):**
1. Login on the assigned date
2. Go to **Attendance** page
3. See blue banner with substitute info
4. Select class and mark attendance

---

## 📋 What You Get

✅ Full substitute teacher management
✅ Automatic class visibility for substitutes
✅ Visual banner with original teacher info
✅ Simple, professional interface
✅ No duplicate assignments allowed
✅ Works seamlessly with attendance

---

## ⚠️ Important Notes

- **Date restriction:** Can only assign for today or future dates
- **One substitute per class per day:** System prevents duplicates
- **Role required:** Must be logged in as ACCOUNTANT to manage
- **Auto-refresh:** Teachers see substitute classes immediately

---

## 🐛 Quick Fixes

**Problem:** Permission error
**Solution:** Restart backend, clear browser cache, login as ACCOUNTANT

**Problem:** Table doesn't exist
**Solution:** Run migration command again: `npx prisma migrate dev`

**Problem:** Changes not showing
**Solution:** Hard refresh browser: `Ctrl+Shift+R`

---

## 📄 Full Documentation
See `SUBSTITUTE_TEACHER_FEATURE_SUMMARY.md` for complete details.
