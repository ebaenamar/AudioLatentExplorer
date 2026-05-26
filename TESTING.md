# Testing Guide

## Quick Test Steps

### 1. Load the App
```
Open: http://localhost:8000
```

### 2. Load Samples
- Click **"Load Example Sounds"**
- Wait for 7 files to load
- You should see them listed below the button

### 3. Check Visualization
- You should see 7 colored dots on the canvas
- Each dot should have a **label** (guitar, piano, trumpet, etc.)
- Labels should be **white text on black background**

### 4. Test Simple Query (without CLAP)
- Type **"melodic"** in the search box
- Press Enter or click a preset button
- **Expected:** Piano, trumpet, guitar should get **BIGGER and BRIGHTER**
- **Expected:** Drum should stay **SMALL and DARK**

### 5. Test Different Queries
- **"rhythmic"** → drum, electronic should highlight
- **"harmonic"** → guitar, piano should highlight  
- **"percussive"** → drum should highlight
- **"electronic"** → electronic-beat should highlight

### 6. Test CLAP Real (Optional)
- Toggle ON **"Real CLAP Embeddings"**
- **First time:** Wait 1-2 minutes (downloads model)
- **After:** Try same queries
- **Expected:** More accurate semantic matching

---

## Debugging

### If query doesn't work:
1. Open browser console (F12)
2. Type a query
3. Look for logs:
   - `handleQuery called with: melodic`
   - `Matched keyword: melodic`
   - `Similarities: [...]`

### If labels don't show:
1. Check console for errors
2. Verify files loaded correctly
3. Try refreshing page

### If nothing changes:
1. Verify you're on Moment A tab (not Moment B)
2. Check that files are loaded
3. Look at console logs

---

## Expected Behavior

### Simple Mode (Toggle OFF):
- Instant response
- Keyword matching
- Approximate results

### CLAP Mode (Toggle ON):
- First load: 1-2 min download
- After: ~500ms per query
- Accurate semantic matching
- Real 512D embeddings

---

## Visual Indicators

### Query Working:
- Dots change **size** (bigger = more similar)
- Dots change **color** (yellow/bright = more similar, purple/dark = less similar)
- Changes happen **immediately** when you type

### Query NOT Working:
- All dots stay same size
- All dots stay same color
- No response to typing

---

## Common Issues

### "No difference when typing"
**Solution:** Make sure you're in **Moment A** tab, not Moment B

### "Can't see labels"
**Solution:** Labels are now white text on black background below each dot

### "Old samples loading"
**Solution:** Clear browser cache and refresh

### "CLAP fails to load"
**Solution:** Check internet connection, needs to download ~200MB

---

## Success Criteria

✅ 7 samples load with visible labels  
✅ Typing "melodic" highlights piano/trumpet/guitar  
✅ Typing "rhythmic" highlights drum/electronic  
✅ Typing "percussive" highlights drum only  
✅ Visual changes are immediate and obvious  
✅ CLAP toggle works (optional, takes time)
