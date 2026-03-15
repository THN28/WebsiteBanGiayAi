import { Facebook, Instagram } from 'lucide-react';

export default function Footer() {
    return (
        <footer className="bg-black text-gray-300 py-12">
            <div className="w-[80%] mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
                {/* Cột 1 */}
                <div>
                    <h3 className="text-white font-semibold mb-4 text-lg">HNStore</h3>
                    <p className="text-sm mb-6">
                        Khám phá thế giới cùng chúng tôi – mang đến cho bạn những hành trình tuyệt vời, trải nghiệm đáng
                        nhớ và dịch vụ chất lượng.
                    </p>
                    <div className="flex space-x-3">
                        
                        <a href="https://www.facebook.com/hieunghia.740974" className="p-2 rounded-full bg-neutral-800 hover:bg-neutral-700">
                            <Facebook size={18} />
                        </a>
                        <a href="https://www.instagram.com/_nghia284/" className="p-2 rounded-full bg-neutral-800 hover:bg-neutral-700">
                            <Instagram size={18} />
                        </a>
                    </div>
                </div>

                {/* Cột 2 */}
                <div>
                    <h3 className="text-white font-semibold mb-4 text-lg">Thông tin liên hệ</h3>
                    <ul className="space-y-3 text-sm">
                        <li>📍 120 Đường Yên Lãng, Hà Nội, Việt Nam</li>
                        <li>📞 +84 123 456 789</li>
                        <li>✉️ thn@gmail.com</li>
                        <li>🕒 Làm việc: 08:00 - 22:00 (T2 - CN)</li>
                    </ul>
                </div>
                {/* Cột 3 – Bản đồ */}
                <div className="md:col-span-2">
                    <h3 className="text-white font-semibold mb-4 text-lg">Bản đồ cửa hàng</h3>
                    <div className="w-full h-56 rounded-lg overflow-hidden border border-neutral-800">
                        <iframe
                            title="HNStore Map"
                            src="https://www.google.com/maps?q=120%20Y%C3%AAn%20L%C3%A3ng%20H%C3%A0%20N%E1%BB%99i&output=embed"
                            className="w-full h-full"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                        />
                    </div>
                </div>

              
            </div>
        </footer>
    );
}
