import { useEffect, useState } from "react";
import { Select } from "antd";
import { getAllCategories } from "@/db/categories";
import { getAllIncomeCategories } from "@/db/incomeCategories";
import type { CategoryWithChildren, TransactionType } from "@/types";

interface Props {
  value?: number;
  onChange?: (categoryId: number) => void;
  type?: TransactionType;
}

export default function CategoryPicker({ value, onChange, type = "expense" }: Props) {
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [parentId, setParentId] = useState<number | null>(null);

  useEffect(() => {
    const loader = type === "income" ? getAllIncomeCategories : getAllCategories;
    loader().then(setCategories);
  }, [type]);

  // Derive parent ID from the current value when categories or value changes
  useEffect(() => {
    if (value === undefined || value === null) {
      setParentId(null);
      return;
    }
    for (const parent of categories) {
      if (parent.id === value) {
        setParentId(parent.id);
        return;
      }
      for (const child of parent.children) {
        if (child.id === value) {
          setParentId(parent.id);
          return;
        }
      }
    }
    setParentId(null);
  }, [value, categories]);

  const handleParentChange = (newParentId: number) => {
    setParentId(newParentId);
    const parent = categories.find((c) => c.id === newParentId);
    if (parent && parent.children.length > 0) {
      onChange?.(parent.children[0].id);
    }
  };

  const selectedParent = categories.find((c) => c.id === parentId);
  const hasChildren = selectedParent && selectedParent.children.length > 0;

  return (
    <div style={{ display: "flex", gap: 8 }}>
      <Select
        placeholder={type === "income" ? "选择收入分类" : "选择分类"}
        value={parentId}
        onChange={handleParentChange}
        style={{ flex: 1 }}
        options={categories.map((cat) => ({
          value: cat.id,
          label: `${cat.icon} ${cat.name}`,
        }))}
      />
      {hasChildren && (
        <Select
          placeholder="选择子分类"
          value={value ?? undefined}
          onChange={onChange}
          style={{ flex: 1 }}
          options={selectedParent!.children.map((child) => ({
            value: child.id,
            label: child.name,
          }))}
        />
      )}
    </div>
  );
}
