export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export const STATUS_FLOW = [
  {
    key: "pending",
    label: "Order Placed",
    desc: "Waiting for confirmation",
    icon: "silverware-fork-knife",
    lib: "mci",
  },
  {
    key: "confirmed",
    label: "Order Confirmed",
    desc: "Restaurant accepted your order",
    icon: "checkmark-circle",
    lib: "ion",
  },
  {
    key: "preparing",
    label: "Being Prepared",
    desc: "Chef is cooking your food",
    icon: "chef-hat",
    lib: "mci",
  },
  {
    key: "ready",
    label: "Ready for Pickup",
    desc: "Packed and waiting for rider",
    icon: "bag-handle",
    lib: "ion",
  },
  {
    key: "out_for_delivery",
    label: "On the Way",
    desc: "Rider is heading to you",
    icon: "bicycle",
    lib: "ion",
  },
  {
    key: "delivered",
    label: "Delivered",
    desc: "Enjoy your meal!",
    icon: "home",
    lib: "ion",
  },
];

export const STATUS_INDEX_MAP = STATUS_FLOW.reduce((acc, s, i) => {
  acc[s.key] = i;
  return acc;
}, {});

export const normaliseStatus = (status) => {
  const s = (status || "pending").toLowerCase().replace(/\s+/g, "_");
  if (s === "on_the_way" || s === "outfordelivery") return "out_for_delivery";
  if (s === "placed") return "pending";
  return ORDER_STATUSES.includes(s) ? s : "pending";
};

export const getStatusMeta = (status) => {
  const key = normaliseStatus(status);
  return STATUS_FLOW.find((s) => s.key === key) || STATUS_FLOW[0];
};
