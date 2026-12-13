// [AI_AUTO_VERSION_RULE]: MANDATORY FOR EVERY AI AGENT — Whenever you read and modify ANY file in this project, you MUST: (1) increment GAME_VERSION by +0.1 over the previous version using bumpMinorVersion(GAME_VERSION) (e.g., "21.7" -> "21.8", "21.9" -> "22.0"), (2) prepend a new release object to GAME_CHANGELOG documenting every change made in that version, and (3) keep index.html title/meta synced with GAME_TITLE.

export const AI_AUTO_VERSION_RULE =
  "MANDATORY: Every AI edit MUST increment GAME_VERSION by +0.1 over the previous version and prepend what changed to GAME_CHANGELOG.";

export const GAME_NAME = "Arena Hero";
export const GAME_VERSION = "22.5";
export const GAME_TITLE = `${GAME_NAME} ${GAME_VERSION}`;
export const GAME_FILE_SLUG = `arena_hero_${GAME_VERSION.replace(/\./g, "_")}`;

export interface GameChangelogItem {
  title: string;
  body: string;
}

export interface GameChangelogSection {
  heading: string;
  accent: "amber" | "cyan" | "rose" | "emerald";
  items: readonly GameChangelogItem[];
}

export interface GameChangelogEntry {
  version: string;
  title: string;
  subtitle: string;
  sections: readonly GameChangelogSection[];
}

export function bumpMinorVersion(version: string): string {
  const match = String(version ?? "").trim().match(/^(\d+)(?:\.(\d+))?/);
  if (!match) return "0.1";
  const major = Number.parseInt(match[1], 10);
  const minor = match[2] ? Number.parseInt(match[2], 10) : 0;
  const totalTenths = major * 10 + minor + 1;
  const nextMajor = Math.floor(totalTenths / 10);
  const nextMinor = totalTenths % 10;
  return `${nextMajor}.${nextMinor}`;
}

export function formatVersionBadge(version: string = GAME_VERSION, isVi = true): string {
  return isVi ? `Bản ${version}` : `Patch ${version}`;
}

export const GAME_CHANGELOG: readonly GameChangelogEntry[] = [
  {
    version: "22.5",
    title: "Arena Hero 22.5 — Trang Phục Giáng Sinh Huyền Thoại: Dũng Thánh Kỵ Bắc Cực & Tín Hắc Tinh Linh Đêm Thánh",
    subtitle: "2 SKIN GIÁNG SINH ĐỘC QUYỀN CHO DŨNG & TÍN · VŨ KHÍ LỄ HỘI · HIỆU ỨNG CHIÊU THỨC TUYẾT RƠI & QUÀ TẶNG NÂNG CẤP",
    sections: [
      {
        heading: "🎅 DŨNG — THÁNH KỴ GIÁNG SINH · BẮC CỰC HÀO QUANG",
        accent: "amber",
        items: [
          {
            title: "Ngoại Hình & Vũ Khí Thương Kẹo Cây Thánh Tích:",
            body: "Áo choàng đỏ viền lông tuyết trắng, mũ Ông Già Noel viền sao vàng, vòng hoa tầm gửi xoay quanh thân và thanh Thương Kẹo Giáng Sinh đỉnh Ngôi Sao Bethlehem tỏa hoa tuyết.",
          },
          {
            title: "Hiệu Ứng Chiêu Thức & Hóa Tuần Lộc Băng 3 Đầu:",
            body: "Mỗi đòn đánh và chiêu C1/C2/C3 bung dải ruy-băng đỏ-vàng, bông tuyết tinh thể 6 cánh, chuông vàng ngân vang và hóa thân Tuần Lộc Bắc Cực 3 Đầu Sừng Băng cùng sóng xung kích lễ hội.",
          },
        ],
      },
      {
        heading: "🎄 TÍN — HẮC TINH LINH ĐÊM THÁNH · BÓNG QUÀ ĐÔNG",
        accent: "rose",
        items: [
          {
            title: "Ngoại Hình Yêu Tinh Bóng Đêm & Song Đao Kẹo Gậy:",
            body: "Trang phục xanh thông đêm viền bạc, mũ nhọn yêu tinh gắn chuông vàng, thắt lưng ruy-băng đỏ và cặp Song Đao Kẹo Bạc Hà xoay cùng mảnh băng lơ lửng.",
          },
          {
            title: "Chiêu Thức, Hộp Quà Mặt Đất & Lãnh Địa Băng Đen-Trắng:",
            body: "Đòn đánh, C1, C2 phóng hộp quà-pha lê tuyết hóa thành Hộp Quà Nơ Vàng phát sáng dưới đất để Tín nhặt hồi chiêu; chiêu cuối giữ trọn tương phản trắng-đen rực rỡ chủ đề Đông Thánh.",
          },
        ],
      },
    ],
  },
  {
    version: "22.4",
    title: "Arena Hero 22.4 — Giao Diện Phong Cách Liên Quân: Sảnh Chiến Trận Động · Chọn Tướng Cạnh Trái · Khu Vực Trang Phục",
    subtitle: "SẢNH CHỜ ẢNH ĐỘNG TƯỚNG ĐẤU NHAU · NÚT VÀO CHƠI GÓC PHẢI · CHỌN TƯỚNG DỒN TRÁI · KHU VỰC TRANG PHỤC (SKIN)",
    sections: [
      {
        heading: "⚔️ SẢNH CHỜ LIÊN QUÂN & CẢNH GIAO TRANH ĐỘNG TOÀN MÀN HÌNH",
        accent: "amber",
        items: [
          {
            title: "Nền Sảnh Hoạt Ảnh Giao Chiến Giữa Các Tướng:",
            body: "Sảnh chính thay thế khu vực chọn tướng bằng khung cảnh hoạt ảnh trận chiến trực tiếp giữa Danh, Uyên, Kin đối đầu Tuấn, Tin và Luận với đầy đủ chiêu thức, tia năng lượng và va chạm sống động.",
          },
          {
            title: "Bố Cục Sảnh Gọn Gàng · Nút Vào Chơi Góc Phải:",
            body: "Loại bỏ hoàn toàn bảng chọn tướng khỏi sảnh chờ; cụm Hồ sơ, Xu, Âm thanh, Toàn màn hình đặt gọn trên thanh đỉnh, thanh công cụ dưới góc trái và nút VÀO CHƠI kèm bộ chọn bản đồ nằm nổi bật tại góc dưới bên phải.",
          },
        ],
      },
      {
        heading: "🛡️ CHỌN TƯỚNG DỒN TRÁI & KHU VỰC TRANG PHỤC (SKIN)",
        accent: "cyan",
        items: [
          {
            title: "Bố Cục Chọn Tướng Chuẩn Liên Quân:",
            body: "Khi bấm VÀO CHƠI ở sảnh sẽ chuyển sang màn hình Chọn Tướng với bộ lọc vai trò và lưới chân dung dồn gọn sang cột bên trái, nhường toàn bộ sân khấu trung tâm-phải cho tướng 2D động, bộ kỹ năng và nút Khóa Tướng.",
          },
          {
            title: "Khu Vực Trang Phục (Skin) Trước Khi Vào Trận:",
            body: "Sau khi khóa tướng sẽ tiến vào khu vực Trang Phục riêng của vị tướng đó (hiển thị trang phục Nguyên Bản Mặc Định và ô thông báo trang phục riêng tạm thời chưa có) cùng nút VÀO TRẬN ở góc dưới bên phải.",
          },
        ],
      },
    ],
  },
  {
    version: "22.3",
    title: "Arena Hero 22.3 — Tăng Sức Mạnh Tin Tặc & Tuấn · Chuẩn Hóa Trắng-Đen C3 Tin & Luận",
    subtitle: "BUFF TOÀN DIỆN TIN TẶC & TUẤN · CẢNH TRẮNG NGƯỜI & CHIÊU ĐEN C3 TIN/LUẬN · MỚI CƠ CHẾ GIAO TRANH",
    sections: [
      {
        heading: "⚔️ TĂNG SỨC MẠNH & CƠ CHẾ CHIÊU THỨC TIN TẶC",
        accent: "rose",
        items: [
          {
            title: "Chỉ số, Hào Quang Quá Tải & Ấn Yếu Điểm (+16% ST nhận):",
            body: "Tăng tốc độ đánh cơ bản (0,48s → 0,39s), tầm đánh (86 → 98), tốc chạy (120 → 130) và tỉ lệ/sát thương Chí Mạng. Mỗi tầng Cộng Hưởng tăng thêm +5% Công, +4% Tốc đánh & hút máu; kích hoạt Quá Tải mở Hào Quang 4s (+18% Công, +22% Tốc đánh, +16% Tốc chạy, +5% Hút máu) và cường hóa +28% ST chiêu kế. Kích nổ Ấn khiến địch chịu +16% ST trong 4s và rơi sẵn Ma Thạch (1,8s ICD).",
          },
          {
            title: "C1 Hai Nhịp Dư Chấn · C2 Tam Tinh Thể · C3 Kết Liễu Máu Đã Mất:",
            body: "C1 lướt 270px tạo Khiên 12% HP và nổ 2 Dư Chấn liên hoàn (lướt Quá Tải chắc chắn Chí Mạng); C2 phóng 3 Ma Thạch hội tụ với lực hút từ trường 160px & choáng 0,45s khi nhặt; C3 kéo dài Lãnh Địa Trắng Đen lên 1,85s, Đại Trảm chắc chắn Chí Mạng cộng thêm tới +65% ST theo máu đã mất (40% Boss), rơi 2 Ma Thạch, 4 đợt Ảnh Trảm và hoàn 40% hồi C1/C2 khi hạ gục hoặc trúng Boss.",
          },
        ],
      },
      {
        heading: "❄️ TĂNG SỨC MẠNH & CƠ CHẾ CHIÊU THỨC TUẤN",
        accent: "cyan",
        items: [
          {
            title: "Nội Tại Tích Tầng Chiến Đấu & Cổng Dịch Chuyển Buff:",
            body: "Tăng chỉ số gốc (1040 HP, 68 Công, 0,36s tốc đánh) và hồi C3 còn 21s. Khi chưa kích hoạt hồi sinh, mỗi tầng Nội Tại tăng +4% Công & +0,6% Hút máu (tối đa 12 tầng); khi tái sinh nhận 0,65s miễn khống chế & 2,2s Nhị Giới. Bước qua Cổng C1 tạo Khiên 10% HP, +30% Tốc chạy, giảm 0,8s C2 và tung Trảm Xích 105 + 90% Công.",
          },
          {
            title: "Đột Kích Chí Mạng, C2 Tạo Giáp & Lãnh Địa C3 Giật Xích Sét:",
            body: "Đòn Đột Kích tầm 340px chắc chắn Chí Mạng (+7% máu đã mất) và giảm 1,5s C1; C1 trong Nhị Giới lướt 255px với nhát 2 chắc chắn Chí Mạng (+4% máu đã mất). C2 ngoài C3 tạo Khiên 9% HP + Xung Chấn; C2 trong C3 hất tung chắc chắn Chí Mạng, +1 lần lướt C1 & Khiên 8%. Trong C3 nhận +15% Hút máu toàn phần, giật Xích Không Gian mỗi 1,15s hồi 2,5% HP và nổ sập Lãnh Địa khi hết giờ.",
          },
        ],
      },
      {
        heading: "⚫⚪ SỬA ĐÚNG MÀU CẢNH TRẮNG · NGƯỜI & CHIÊU ĐEN (C3 TIN & LUẬN)",
        accent: "amber",
        items: [
          {
            title: "Đảo ngược đúng tương phản Anime Trắng-Đen cho cả Tin Tặc & Luận:",
            body: "Khi kích hoạt C3 của Tin hoặc Luận, toàn bộ nền đấu trường & kiến trúc chuyển sang màu trắng sáng sạch sẽ (#F8FAFC), loại bỏ sương mù tối; trong khi tướng, phân thân, quái, Boss, tia laser, cổng, vết nứt, Ma Thạch và nhát chém chuyển hoàn toàn sang mực đen sắc nét.",
          },
        ],
      },
    ],
  },
  {
    version: "22.2",
    title: "Arena Hero 22.2 — Tối Ưu Toàn Màn Hình Mượt 60 FPS Không Giật Khựng",
    subtitle: "NGÂN SÁCH PIXEL HIDPI · KHỬ CẤP PHÁT BỘ NHỚ VFX · TÁCH LỚP COMPOSITOR & ĐỆM GRADIENT",
    sections: [
      {
        heading: "⚡ KHẮC PHỤC LAG, GIẬT & KHỰNG KHI CHƠI TOÀN MÀN HÌNH",
        accent: "cyan",
        items: [
          {
            title: "Giới hạn ngân sách điểm ảnh HiDPI thông minh (≥1.0x sắc nét):",
            body: "Bổ sung hàm computeCanvasBackingDpr cân bằng mật độ điểm ảnh tối đa theo cấu hình máy (Saver/Balanced/High) để toàn màn hình Retina/2K/4K luôn giữ độ sắc nét tối thiểu 1.0x mà không quá tải fill-rate GPU.",
          },
          {
            title: "Loại bỏ cấp phát bộ nhớ & gradient mỗi khung hình:",
            body: "Tái sử dụng mảng đệm tĩnh cho xiềng xích phân đoạn, khối lập phương 3D Nhị Giới, giải ngân hà và bộ đệm colorWithAlpha; đồng thời đệm sẵn lớp phủ khí quyển Nhị Giới, cực quang Hầm Băng và hào quang bản đồ bằng offscreen stamp.",
          },
          {
            title: "Tối ưu tầng kết xuất HUD & vòng thích nghi nhịp khung:",
            body: "Tách riêng layer compositor cho canvas và HUD, tắt backdrop-filter nặng trong lúc giao tranh, đổi pulse sang transform/opacity và đưa bộ điều phối hiệu năng vào tự động cập nhật độ phân giải khi phát hiện khựng khung.",
          },
        ],
      },
    ],
  },
  {
    version: "22.1",
    title: "Arena Hero 22.1 — Sửa Lỗi Kết Xuất Nhị Giới & Hoàn Thiện Bộ Trang Bị Gợi Ý Tuấn",
    subtitle: "VÁ LỖI HIỂN THỊ KẺ ĐỊCH TRONG NHỊ GIỚI · ĐỒNG BỘ HÀO QUANG TUẤN · BỔ SUNG BỘ TRANG BỊ MẪU",
    sections: [
      {
        heading: "🛠️ SỬA LỖI KẾT XUẤT & HOÀN THIỆN TUẤN",
        accent: "cyan",
        items: [
          {
            title: "Vá lỗi hiển thị xiềng xích kẻ địch & hào quang Nhị Giới:",
            body: "Đưa hiệu ứng khóa Nhị Giới/xiềng xích kẻ địch về đúng hàm trạng thái mục tiêu và kích hoạt hào quang tầng Nội Tại + Bát Giác C3 quanh Tuấn.",
          },
          {
            title: "Bổ sung bộ trang bị đề xuất & tối ưu tương thích âm thanh:",
            body: "Thêm 2 lối lên đồ chuẩn cho Tuấn (Chí Mạng Đột Kích & Hồi Chiêu 45% Sinh Tồn) và bảo vệ khởi tạo bộ âm thanh trên môi trường kiểm thử.",
          },
        ],
      },
    ],
  },
  {
    version: "22.0",
    title: "Arena Hero 22.0 — Ra Mắt Tướng Mới #30: Tuấn · Sát Thủ Nhị Giới",
    subtitle: "SONG CỔNG DỊCH CHUYỂN · KHÔNG GIAN THỨ 2 TÔNG LẠNH & XÍCH CHÉO 4 GÓC · TÁCH TẦM NHÌN CO-OP",
    sections: [
      {
        heading: "❄️ TƯỚNG MỚI #30: TUẤN (SÁT THỦ NHỊ GIỚI)",
        accent: "cyan",
        items: [
          {
            title: "Chiêu 1 — Cổng Dịch Chuyển Không Gian (11,5s):",
            body: "Ngoài Nhị Giới đặt lần lượt Cổng Đẩy (2s) và Cổng Hút (2s), tồn tại 8s, kẻ địch hoặc Tuấn đi qua sẽ dịch chuyển sang cổng còn lại. Trong Không Gian Thứ 2 biến thành Lướt Chém 2 nhát ở cuối đường lướt (dùng 2 lần).",
          },
          {
            title: "Chiêu 2 — Tiến Vào Nhị Giới / Đột Kích Hất Tung (6,5s):",
            body: "Tiến vào Không Gian Thứ 2 trong 3s: kẻ địch đứng yên, màn hình đổi sang tông lạnh kèm xích băng chéo 4 góc, đòn đánh kế đột kích hồi 250 HP + 50% Công. Khi dùng trong C3 biến thành đòn lao cực dài đẩy địch tới điểm cuối, chém hất tung 0,75s và tăng 20% hồi máu gốc.",
          },
          {
            title: "Chiêu 3 — Lãnh Địa Nhị Giới & Nội Tại Tái Sinh:",
            body: "Kéo bản thân, kẻ địch (và đồng đội đứng trong vùng) vào Không Gian Thứ 2: Tuấn +35% ST, 20% miễn thương, +35% tốc chạy; quái thường bị hút chịu +20% ST nhận, -20% tốc chạy, -20% ST (Boss miễn nhiễm); quái ngoài đứng yên và đồng đội ngoài chỉ thấy/đánh quái bên ngoài. Mỗi lần vào Nhị Giới tích 1 Nội Tại để tự kích hoạt hồi 150 HP/tầng + nổ 200 ST/tầng khi tử trận (1 lần duy nhất).",
          },
        ],
      },
      {
        heading: "🎨 THIẾT KẾ ĐỘC BẢN & TỐI ƯU HIỂN THỊ",
        accent: "emerald",
        items: [
          {
            title: "Ngoại hình, Song Đoản Nhận Nhị Giới & Xiềng Xích Màn Hình:",
            body: "Thiết kế mặt nạ sừng bất đối xứng, áo choàng xé đôi viền khe nứt, Song Đoản Nhận Nhị Giới, 5 icon kỹ năng SVG riêng, âm thanh Web Audio và hiệu ứng xích băng 4 góc màn hình không lặp lại bất kỳ tướng nào trước đó.",
          },
        ],
      },
    ],
  },
  {
    version: "21.9",
    title: "Arena Hero 21.9 — Sửa Lỗi Đứng Hình Màn Hình Ngang & Chống Giật Nhòe Toàn Màn Hình",
    subtitle: "SỬA ĐỨNG HÌNH KHI VÀO TRẬN NGANG · HIỂN THỊ SẮC NÉT FULL MÀN HÌNH · ỔN ĐỊNH 60 FPS KHÔNG KHỰNG",
    sections: [
      {
        heading: "🖼️ SỬA TRIỆT ĐỂ LỖI ĐỨNG HÌNH KHI VÀO TRẬN MÀN HÌNH NGANG",
        accent: "cyan",
        items: [
          {
            title: "Đồng bộ luồng vẽ Canvas với trình kết xuất hệ thống:",
            body: "Loại bỏ cờ desynchronized gây tách khung hình khiến màn hình trận đấu bị đóng băng như ảnh tĩnh khi chuyển từ sảnh sang giao diện ngang trong khi âm thanh vẫn phát.",
          },
          {
            title: "Khởi chạy vòng lặp vẽ & căn khung ngay khi vào trận:",
            body: "Tự động đóng mọi lớp phủ modal, đồng bộ kích thước Canvas hậu bố cục và kích hoạt ngay khung hình đầu tiên khi vào trận mới, tiếp tục màn hoặc Co-op.",
          },
        ],
      },
      {
        heading: "⚡ CHỐNG GIẬT & HẾT NHÒE KHI BẬT TOÀN MÀN HÌNH",
        accent: "emerald",
        items: [
          {
            title: "Giữ độ phân giải gốc sắc nét (>= 1.0x DPR):",
            body: "Khóa renderScale = 1 và minDpr = 1 trên mọi cấu hình, mở rộng trần kích thước Canvas tới 3840px (máy tính) / 2560–2880px (di động) để không bị giảm độ phân giải gây nhòe khi phóng toàn màn hình.",
          },
          {
            title: "Khóa nhịp 60 FPS mượt mà & chống lặp sự kiện resize:",
            body: "Loại bỏ chế độ tự hạ xuống 45 FPS gây khựng khung hình lệch pha trên màn 60Hz, bỏ resize Canvas giữa trận và gộp sự kiện viewport theo rAF chỉ cập nhật khi kích thước thực sự đổi.",
          },
        ],
      },
    ],
  },
  {
    version: "21.8",
    title: "Arena Hero 21.8 — Cân Bằng Sa Ny · Nhật · Bách, Tăng Mạnh Đốt Long Hói & Nâng Cấp Thái",
    subtitle: "NERF SA NY, NHẬT & NHẸ BÁCH · BUFF MẠNH THIÊU ĐỐT LONG HÓI · NÂNG CẤP HIỆU ỨNG & SỨC MẠNH THÁI",
    sections: [
      {
        heading: "🔥 TĂNG MẠNH SÁT THƯƠNG ĐỐT LONG HÓI & NÂNG CẤP TOÀN DIỆN THÁI",
        accent: "amber",
        items: [
          {
            title: "Long Hói — Bùng Nổ Thiêu Đốt & Đòn Đánh Thứ 3:",
            body: "Tăng mạnh sát thương đốt theo % máu & mỗi cộng dồn (6,8% HP/s + 5,5% ATK/tầng), khuếch đại cháy từ 1,30x lên 1,75x (5,5s), tăng sát thương nổ Hỏa Bộc Phát & bán kính cháy lan 115px; đòn đánh thường thứ 3 tung Hỏa Tiễn bùng cháy +2 tầng thiêu đốt; Hồ Hỏa Cửu Vĩ tối đa 3 đạn/chiêu và C3 tăng lên 9 nhịp mưa lửa (mỗi nhịp +2 tầng cháy).",
          },
          {
            title: "Thái — Phá Giáp Bá Chủ, Kiên Cường & Hố Lửa Đấu Trường:",
            body: "Thêm hiệu ứng Ấn Phá Giáp (tối đa 5 tầng, tăng tới +25% sát thương gánh chịu); từ 3 tầng Chiến Ý nhận +25% Kiên Cường kháng khống chế; C1 Húc Tường gây thêm Địa Chấn 165px và hoàn 40% hồi chiêu C1; C2 Nhảy Đập miễn khống chế khi đang bay và để lại Hố Lửa Đấu Trường 3s hút & đốt Phá Giáp; C3 Đấu Trường mở rộng 445px, phóng Song Sóng Xung Kích khi đầy Chiến Ý, Cọc Lôi đánh sét và hồi 3% HP/s theo nhịp.",
          },
        ],
      },
      {
        heading: "⚖️ GIẢM SỨC MẠNH SA NY, NHẬT & ĐIỀU CHỈNH NHẸ BÁCH",
        accent: "rose",
        items: [
          {
            title: "Sa Ny — Giảm Khống Chế Boss, Sát Thương & Tạo Khiên:",
            body: "Thôi Miên C1 rút xuống 4,6s và giới hạn thời gian khống chế lên Boss tối đa 2,6s/lượt; Hoa Mộng C2 giảm làm chậm từ 90% còn 65%, bán kính 200px, giảm hồi máu và sát thương AP; C3 Đại Mộng Dũng còn 7,5s; Nội tại Thề Nguyền tăng hồi chiêu lên 42s và giảm lượng hồi/bất tử.",
          },
          {
            title: "Nhật — Giảm Sát Thương Tầm Xa, Hồi Phục & Tốc Đánh Trần:",
            body: "Điều chỉnh tốc độ đánh cơ bản từ 0,36s lên 0,44s và giảm trần AS/Chí Mạng; giảm thưởng sát thương nội tại tối đa còn +28%; giảm hồi máu mỗi đòn/hạ gục, C1 choáng 0,55s & giảm sát thương, C2 còn +42% tốc đánh / xuyên 3 mục tiêu, C3 còn 9s với hồi 3,2% HP/s.",
          },
          {
            title: "Bách — Giảm Nhẹ Chống Chịu & Bùng Nổ:",
            body: "Giảm nhẹ miễn thương khi lướt (50% → 42%) và khi C3 (65% → 58%), tăng tốc lướt còn +18%, giảm nhẹ sát thương Ấn Gió, hồi máu khi trúng đòn và tăng nhẹ hồi chiêu C1/C2.",
          },
        ],
      },
    ],
  },
  {
    version: "21.7",
    title: "Arena Hero 21.7 — Chuẩn Hóa Phiên Bản, Shop Liên Quân & Tối Ưu Độ Mượt",
    subtitle: "ĐỔI TÊN BẢN 21.7 · QUY TẮC AI TỰ TĂNG +0.1 · SHOP 3 CỘT × 40 HÀNG · TỐI ƯU FPS & P2P",
    sections: [
      {
        heading: "🏷️ PHIÊN BẢN 21.7 & QUY CHUẨN TỰ ĐỘNG CẬP NHẬT",
        accent: "amber",
        items: [
          {
            title: "Đổi tên game thành Arena Hero 21.7:",
            body: "Đồng bộ tiêu đề game, nút phiên bản sảnh chờ, bảng thông tin bản cập nhật, mã chia sẻ/lưu trữ và tên file xuất HTML độc lập sang 21.7.",
          },
          {
            title: "Quy tắc AI tự tăng +0.1 phiên bản:",
            body: "Bổ sung chỉ thị [AI_AUTO_VERSION_RULE] tại các tệp nguồn chính và module gameVersion.ts để mọi AI khi đọc/chỉnh sửa đều tự động nâng phiên bản thêm +0.1 so với bản trước và ghi đầy đủ nội dung cập nhật.",
          },
        ],
      },
      {
        heading: "🛡️ GIAO DIỆN SHOP PHONG CÁCH LIÊN QUÂN",
        accent: "cyan",
        items: [
          {
            title: "Chia cột dọc theo độ hiếm tăng dần:",
            body: "Hiển thị từ trái qua phải (Thường → Trung Cấp → Cao Cấp → Hiếm → Sử Thi → Thần Thoại), mỗi bậc tối đa 3 cột con và tối đa 40 hàng dọc, có thanh nhảy nhanh độ hiếm.",
          },
          {
            title: "Tối giản cho màn hình ngang:",
            body: "Lược bỏ các nút lọc rối mắt, làm rõ icon, chỉ số chính, giá Xu và bảng chi tiết bên phải để thao tác mua/bán mượt trên cả điện thoại và máy tính.",
          },
        ],
      },
      {
        heading: "⚡ TỐI ƯU HIỆU NĂNG & CHƠI ONLINE P2P",
        accent: "emerald",
        items: [
          {
            title: "Giảm khựng lag trên máy yếu:",
            body: "Tối ưu vòng lặp render, quản lý VFX/shadowBlur và đồng bộ gói tin Co-op P2P giúp giữ ổn định khung hình mà vẫn giữ nguyên hiệu ứng chiến đấu.",
          },
        ],
      },
    ],
  },
  {
    version: "11.8",
    title: "Arena Hero 11.8 — Cân Bằng Luận, Buff Boss & 27 Màn",
    subtitle: "NERF LUẬN (VẾT NỨT & C1) · TĂNG SỨC MẠNH 9 BOSS · 27 MÀN & 9 CHỦNG QUÁI · CO-OP 6 SỐ",
    sections: [
      {
        heading: "⚖️ CÂN BẰNG TƯỚNG (11.8) — GIẢM SÁT THƯƠNG LUẬN",
        accent: "rose",
        items: [
          {
            title: "Nội tại Vết Nứt Không Gian:",
            body: "Giảm sát thương mỗi nhịp vết nứt từ 11 + 22% AP (mỗi 0,45s) xuống còn 7 + 13% AP (mỗi 0,5s), giới hạn tối đa 14 đoạn vết nứt chồng chéo.",
          },
          {
            title: "Chiêu 1 — Mảnh Vỡ Không Gian (C1):",
            body: "Giảm sát thương mỗi mảnh năng lượng từ 42 + 58% AP xuống còn 28 + 38% AP (vẫn giữ xuyên thấu và phân nhánh qua Cổng C2).",
          },
        ],
      },
      {
        heading: "👑 TĂNG SỨC MẠNH BOSS & 9 ĐẠI TRÙM ĐỘC BẢN",
        accent: "amber",
        items: [
          {
            title: "Buff Sức Mạnh Boss (11.8):",
            body: "Tăng nhẹ máu (+11% → +14%), sát thương (+9% → +11%) và tốc độ truy đuổi cho toàn bộ 9 Đại Trùm.",
          },
          {
            title: "Boss Màn 15 & Trùm Cuối Màn 27:",
            body: "Thay Boss Màn 15 thành Trung Boss Pháo Vương Cơ Giới Rex (3 chiêu); Màn 27 là Thiên Thần Sa Ngã Lucifer (6 chiêu, 6 cánh).",
          },
          {
            title: "Khống chế Boss:",
            body: "Bắt đầu từ 1,0s ở Boss 1 (Màn 3) và tăng đều +0,2s mỗi cấp lên 2,6s ở Boss 9 (Màn 27).",
          },
        ],
      },
      {
        heading: "⚔️ 27 MÀN · 9 CHỦNG QUÁI · CO-OP 6 SỐ (11.8)",
        accent: "cyan",
        items: [
          {
            title: "5 Chủng Quái Mới:",
            body: "Xạ Thủ Băng, Quái Cảm Tử, Sát Thủ Bóng Đêm, Hiệp Sĩ Khiên (giảm 30% ST trước mặt) và Tín Đồ Hư Không.",
          },
          {
            title: "Trang bị & Co-op Online:",
            body: "Sắp xếp kho trang bị theo độ hiếm chuẩn xác; hỗ trợ mã phòng/P2P 6 số ngẫu nhiên và tự động chuyển khách vào phòng & trận đấu.",
          },
        ],
      },
    ],
  },
];
