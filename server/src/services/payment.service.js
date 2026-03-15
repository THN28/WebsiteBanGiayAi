const Cart = require('../models/cart.model');
const Payment = require('../models/payment.model');
const Warranty = require('../models/warranty.model');
const PreviewProduct = require('../models/previewProduct.model');

const crypto = require('crypto');
const https = require('https');

const { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } = require('vnpay');

const dayjs = require('dayjs');

function generateWarrantyProduct(products, userId, orderId) {
    const date = new Date();
    const warrantyProduct = products.map((product) => {
        return Warranty.create({
            orderId,
            userId,
            productId: product.productId,
            reason: null,
            status: 'pending',
            receivedDate: date,
            returnDate: dayjs(date).add(7, 'day').toDate(),
        });
    });
    return warrantyProduct;
}

function generatePayID() {
    // Tạo ID thanh toán bao gồm cả giây để tránh trùng lặp
    const now = new Date();
    const timestamp = now.getTime();
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const milliseconds = now.getMilliseconds().toString().padStart(3, '0');
    return `PAY${timestamp}${seconds}${milliseconds}`;
}

class PaymentService {
    async createPayment(paymentMethod, userId) {
        // 1. Tìm giỏ hàng
        const findCart = await Cart.findOne({ userId: userId });
        if (!findCart) {
            throw new Error('Cart not found');
        }

        // 2. --- LOGIC TÍNH TIỀN QUAN TRỌNG (SỬA LỖI 0đ TẠI ĐÂY) ---
        // Kiểm tra xem giỏ hàng có áp dụng coupon hợp lệ không
        const hasCoupon = findCart.coupon && findCart.coupon.code;

        // Nếu có coupon -> dùng finalPrice từ giỏ hàng
        // Nếu KHÔNG có coupon (hoặc finalPrice = 0) -> dùng totalPrice làm giá cuối cùng
        const amount = (hasCoupon && findCart.finalPrice) ? findCart.finalPrice : findCart.totalPrice;
        // -----------------------------------------------------------

        if (paymentMethod === 'momo') {
            return new Promise(async (resolve, reject) => {
                const accessKey = 'F8BBA842ECF85';
                const secretKey = 'K951B6PE1waDMi640xX08PD3vg6EkVlz';
                const partnerCode = 'MOMO';
                const orderId = partnerCode + new Date().getTime();
                const requestId = orderId;
                const orderInfo = `Thanh toan don hang ${findCart.userId}`;
                const redirectUrl = 'http://localhost:3000/api/payment/momo';
                const ipnUrl = 'http://localhost:3000/api/payment/momo';
                const requestType = 'payWithATM';
                const extraData = '';

                // Dùng biến amount đã tính chuẩn ở trên
                const rawSignature =
                    'accessKey=' + accessKey +
                    '&amount=' + amount +
                    '&extraData=' + extraData +
                    '&ipnUrl=' + ipnUrl +
                    '&orderId=' + orderId +
                    '&orderInfo=' + orderInfo +
                    '&partnerCode=' + partnerCode +
                    '&redirectUrl=' + redirectUrl +
                    '&requestId=' + requestId +
                    '&requestType=' + requestType;

                const signature = crypto.createHmac('sha256', secretKey).update(rawSignature).digest('hex');

                const requestBody = JSON.stringify({
                    partnerCode,
                    partnerName: 'Test',
                    storeId: 'MomoTestStore',
                    requestId,
                    amount, // Dùng biến amount
                    orderId,
                    orderInfo,
                    redirectUrl,
                    ipnUrl,
                    lang: 'vi',
                    requestType,
                    autoCapture: true,
                    extraData,
                    orderGroupId: '',
                    signature,
                });

                const options = {
                    hostname: 'test-payment.momo.vn',
                    port: 443,
                    path: '/v2/gateway/api/create',
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(requestBody),
                    },
                };

                const req = https.request(options, (res) => {
                    let data = '';
                    res.on('data', (chunk) => {
                        data += chunk;
                    });
                    res.on('end', () => {
                        try {
                            resolve(JSON.parse(data));
                        } catch (err) {
                            reject(err);
                        }
                    });
                });

                req.on('error', (e) => reject(e));
                req.write(requestBody);
                req.end();
            });
        } else if (paymentMethod === 'vnpay') {
            const vnpay = new VNPay({
                tmnCode: 'DH2F13SW',
                secureSecret: '7VJPG70RGPOWFO47VSBT29WPDYND0EJG',
                vnpayHost: 'https://sandbox.vnpayment.vn',
                testMode: true,
                hashAlgorithm: 'SHA512',
                loggerFn: ignoreLogger,
            });
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            const vnpayResponse = await vnpay.buildPaymentUrl({
                vnp_Amount: amount, // Dùng biến amount đã tính chuẩn
                vnp_IpAddr: '127.0.0.1',
                vnp_TxnRef: `${findCart.userId}_${generatePayID()}`,
                vnp_OrderInfo: `Thanh toan don hang ${findCart.userId}`,
                vnp_OrderType: ProductCode.Other,
                vnp_ReturnUrl: `http://localhost:3000/api/payment/vnpay`,
                vnp_Locale: VnpLocale.VN,
                vnp_CreateDate: dateFormat(new Date()),
                vnp_ExpireDate: dateFormat(tomorrow),
            });

            return vnpayResponse;
        } else if (paymentMethod === 'cod') {
            // --- SỬA LỖI COD TẠI ĐÂY ---
            const payment = await Payment.create({
                userId,
                paymentMethod,
                products: findCart.products,
                fullName: findCart.fullName,
                phone: findCart.phone,
                address: findCart.address,
                coupon: findCart.coupon,
                
                totalPrice: findCart.totalPrice, // Giá gốc
                
                // QUAN TRỌNG: Không lấy findCart.finalPrice trực tiếp
                // Mà lấy biến amount đã tính toán ở đầu hàm
                finalPrice: amount, 
                
                status: 'pending',
            });
            
            // Xóa giỏ hàng sau khi tạo đơn thành công
            await Cart.findByIdAndDelete(findCart._id);
            return payment;
        }
    }

    async getPaymentById(id) {
        const payment = await Payment.findById(id)
            .populate({
                path: 'products.productId',
                select: 'name price discount colors variants',
            })
            .lean();

        const items = payment.products.map((item) => {
            const product = item.productId;
            const color = product.colors.find((c) => c._id.toString() === item.colorId.toString());
            const variant = product.variants.find((v) => v._id.toString() === item.sizeId.toString());

            const priceAfterDiscount = product.price * (1 - (product.discount || 0) / 100);

            return {
                _id: item._id,
                name: product.name,
                price: product.price, // giá gốc
                discount: product.discount, // % giảm
                priceAfterDiscount, // giá sau giảm
                color: color ? color.name : null,
                image: color ? color.images : null,
                size: variant ? variant.size : null,
                quantity: item.quantity,
                subtotal: priceAfterDiscount * item.quantity,
                coupon: payment.coupon,
                paymentMethod: payment.paymentMethod,
                idProduct: product._id,
            };
        });
        return { items, totalPrice: payment.totalPrice, coupon: payment.coupon, paymentMethod: payment.paymentMethod };
    }

  async momoCallback(id) {
        const findCart = await Cart.findOne({ userId: id });
        if (!findCart) {
            throw new Error('Cart not found'); // Sửa lại Error cho chuẩn
        }

        // --- THÊM ĐOẠN NÀY ĐỂ SỬA LỖI 0Đ ---
        const hasCoupon = findCart.coupon && findCart.coupon.code;
        const finalAmount = (hasCoupon && findCart.finalPrice) ? findCart.finalPrice : findCart.totalPrice;
        // -----------------------------------

        const payment = await Payment.create({
            products: findCart.products,
            totalPrice: findCart.totalPrice,
            fullName: findCart.fullName,
            phone: findCart.phone,
            address: findCart.address,
            
            // SỬA TẠI ĐÂY: Dùng biến finalAmount đã tính toán
            finalPrice: finalAmount, 
            
            coupon: findCart.coupon,
            userId: id,
            paymentMethod: 'momo',
            status: 'pending',
        });

        await Cart.findByIdAndDelete(findCart._id);
        return payment;
    }

    async vnpayCallback(id) {
        const findCart = await Cart.findOne({ userId: id });
        if (!findCart) {
            throw new Error('Cart not found');
        }

        // --- THÊM ĐOẠN NÀY ---
        const hasCoupon = findCart.coupon && findCart.coupon.code;
        const finalAmount = (hasCoupon && findCart.finalPrice) ? findCart.finalPrice : findCart.totalPrice;
        // ---------------------

        const payment = await Payment.create({
            products: findCart.products,
            totalPrice: findCart.totalPrice,
            fullName: findCart.fullName,
            phone: findCart.phone,
            address: findCart.address,
            
            // SỬA TẠI ĐÂY
            finalPrice: finalAmount, 
            
            coupon: findCart.coupon,
            userId: id,
            paymentMethod: 'vnpay',
            status: 'pending',
        });

        await Cart.findByIdAndDelete(findCart._id);
        return payment;
    }

    async getAllOrder() {
        // Lấy toàn bộ đơn hàng + populate sản phẩm
        const payments = await Payment.find()
            .populate({
                path: 'products.productId',
                select: 'name price discount colors variants',
            })
            .populate('userId', 'fullName email phone') // thông tin người dùng
            .lean()
            .sort({ createdAt: -1 });

        // Duyệt từng đơn hàng
        const orders = payments.map((payment) => {
            // Duyệt từng sản phẩm trong đơn hàng
            const items = payment.products
                .map((item) => {
                    const product = item.productId;
                    if (!product) return null;

                    const color = product.colors?.find((c) => c._id.toString() === item.colorId.toString());
                    const variant = product.variants?.find((v) => v._id.toString() === item.sizeId.toString());

                    const priceAfterDiscount = product.price * (1 - (product.discount || 0) / 100);

                    return {
                        _id: item._id,
                        name: product.name,
                        price: product.price,
                        discount: product.discount || 0,
                        priceAfterDiscount,
                        color: color ? color.name : null,
                        image: color ? color.images : null,
                        size: variant ? variant.size : null,
                        quantity: item.quantity,
                        subtotal: priceAfterDiscount * item.quantity,
                        idProduct: product._id,
                    };
                })
                .filter(Boolean);

            return {
                _id: payment._id,
                user: payment.userId || null,
                items,
                totalPrice: payment.totalPrice,
                finalPrice: payment.finalPrice,
                coupon: payment.coupon,
                paymentMethod: payment.paymentMethod,
                status: payment.status,
                createdAt: payment.createdAt,
                phone: payment.phone,
                address: payment.address,
                fullName: payment.fullName,
            };
        });

        return orders;
    }

    async updateOrderStatus(orderId, status) {
        const order = await Payment.findByIdAndUpdate(orderId, { status }, { new: true });
        if (status === 'delivered') {
            await generateWarrantyProduct(order.products, order.userId, order._id);
        }
        return order;
    }

    async getOrderHistory(userId) {
        const payments = await Payment.find({ userId })
            .populate({
                path: 'products.productId',
                select: 'name price discount colors variants',
            })
            .populate('userId', 'fullName email phone') // thông tin người dùng
            .lean()
            .sort({ createdAt: -1 });

        const previewProducts = await PreviewProduct.find({ userId });

        // Duyệt từng đơn hàng
        const orders = payments.map((payment) => {
            // Duyệt từng sản phẩm trong đơn hàng
            const items = payment.products
                .map((item) => {
                    const product = item.productId;
                    if (!product) return null;

                    const color = product.colors?.find((c) => c._id.toString() === item.colorId.toString());
                    const variant = product.variants?.find((v) => v._id.toString() === item.sizeId.toString());
                    const previewProduct = previewProducts.find(
                        (p) => p.productId.toString() === product._id.toString(),
                    );

                    const priceAfterDiscount = product.price * (1 - (product.discount || 0) / 100);

                    return {
                        _id: item._id,
                        name: product.name,
                        price: product.price,
                        discount: product.discount || 0,
                        priceAfterDiscount,
                        color: color ? color.name : null,
                        image: color ? color.images : null,
                        size: variant ? variant.size : null,
                        quantity: item.quantity,
                        subtotal: priceAfterDiscount * item.quantity,
                        idProduct: product._id,
                        previewProduct: previewProduct,
                    };
                })
                .filter(Boolean);

            return {
                _id: payment._id,
                user: payment.userId || null,
                items,
                totalPrice: payment.totalPrice,
                finalPrice: payment.finalPrice,
                coupon: payment.coupon,
                paymentMethod: payment.paymentMethod,
                status: payment.status,
                createdAt: payment.createdAt,
                phone: payment.phone,
                address: payment.address,
                fullName: payment.fullName,
            };
        });

        return orders;
    }
}

module.exports = new PaymentService();
