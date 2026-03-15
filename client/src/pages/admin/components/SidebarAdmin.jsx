import React from 'react';
import { Menu } from 'antd';
import {
    PieChartOutlined,
    AppstoreOutlined,
    ShoppingOutlined,
    DollarOutlined,
    ThunderboltFilled,
} from '@ant-design/icons';
import { FileText, MessageCircle, Phone, Shield } from 'lucide-react';

function SidebarAdmin({ selectedKey, onSelect }) {
    const menuItems = [
        {
            key: 'dashboard',
            icon: <PieChartOutlined />,
            label: <span className="font-medium text-lg">Thống kê</span>,
        },
        {
            key: 'category',
            icon: <AppstoreOutlined />,
            label: <span className="font-medium text-lg">Danh mục</span>,
        },
        {
            key: 'product',
            icon: <ShoppingOutlined />,
            label: <span className="font-medium text-lg">Sản phẩm</span>,
        },
        {
            key: 'coupon',
            icon: <DollarOutlined />,
            label: <span className="font-medium text-lg">Mã giảm giá</span>,
        },
        {
            key: 'order',
            icon: <ShoppingOutlined />,
            label: <span className="font-medium text-lg">Đơn hàng</span>,
        },
        {
            key: 'warranty',
            icon: <Shield size={16} />,
            label: <span className="font-medium text-lg">Bảo hành</span>,
        },
        {
            key: 'message',
            icon: <MessageCircle size={16} />,
            label: <span className="font-medium text-lg">Tin nhắn</span>,
        },
        {
            key: 'flashSale',
            icon: <ThunderboltFilled size={16} />,
            label: <span className="font-medium text-lg">Khuyến mãi</span>,
        },
        {
            key: 'blog',
            icon: <FileText size={16} />,
            label: <span className="font-medium text-lg">Blog</span>,
        },
        {
            key: 'contact',
            icon: <Phone size={16} />,
            label: <span className="font-medium text-lg">Liên hệ</span>,
        },
    ];

    return (
        <div className="flex flex-col">
            <Menu
                mode="inline"
                selectedKeys={[selectedKey]}
                onClick={({ key }) => onSelect && onSelect(key)}
                items={menuItems}
                className="border-r-0 text-white"
                style={{
                    background: 'transparent',
                }}
                theme="dark"
            />
        </div>
    );
}

export default SidebarAdmin;
