# Script Vault (Deploy lên Vercel)

Dự án web dán code Lua và tự sinh link riêng với mã chỉ gồm **CHỮ IN HOA & SỐ (`A-Z`, `0-9`)**, không có ký tự đặc biệt.

- Mở link bằng **trình duyệt**: hiện thông báo bảo vệ và đoạn `loadstring(...)` giống ảnh mẫu.
- Chạy bằng **Roblox `game:HttpGet`**: trả về mã Lua gốc để chạy trực tiếp.

## Cách đưa lên Vercel

1. Giải nén file `script-vault.zip`.
2. Tạo repo mới trên GitHub và tải toàn bộ file bên trong lên (`index.html`, `package.json`, `vercel.json`, thư mục `api/`).
3. Vào Vercel (`https://vercel.com/baonguyen42414f-5760`) -> **Add New… > Project** -> chọn repo vừa tạo -> bấm **Deploy**.
4. Vào tab **Storage** trong dự án Vercel -> thêm **Upstash Redis** (gói miễn phí) để lưu trữ code.
5. Vào tab **Deployments** -> bấm **Redeploy** để web nhận biến môi trường Redis.
