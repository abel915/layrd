// Every admin page, in sidebar order. The admin sidebar, the shop header's
// ☰ menu and the floating "Admin" button all read this list, so a new admin
// page only needs adding here.
export const ADMIN_PAGES: { label: string; icon: string; href: string }[] = [
    { label: "Dashboard", icon: "dashboard", href: "/admin/dashboard" },
    { label: "Products", icon: "products", href: "/admin/productmanagement" },
    { label: "Bundles", icon: "bundles", href: "/admin/bundles" },
    { label: "Releases", icon: "releases", href: "/admin/releasemanagment" },
    { label: "Orders", icon: "orders", href: "/admin/orders" },
    { label: "Customers", icon: "customers", href: "/admin/customers" },
    { label: "Wholesale", icon: "wholesale", href: "/admin/wholesale" },
    { label: "Reviews", icon: "reviews", href: "/admin/reviews" },
    { label: "Promotions", icon: "promotions", href: "/admin/promotions" },
    { label: "Analytics", icon: "analytics", href: "/admin/analytics" },
];

// Quick actions shown under the page list outside the admin area.
export const ADMIN_ACTIONS: { label: string; href: string }[] = [
    { label: "+ New product", href: "/admin/editproduct" },
    { label: "+ New bundle", href: "/admin/editbundles" },
];
