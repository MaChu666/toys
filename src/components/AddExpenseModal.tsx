import { useEffect, useState } from "react";
import { Modal, Form, InputNumber, DatePicker, Input, message } from "antd";
import dayjs from "dayjs";
import CategoryPicker from "./CategoryPicker";
import { addExpense, updateExpense } from "@/db/expenses";
import { useAppStore } from "@/stores/appStore";
import { today } from "@/lib/format";
import type { AddExpenseInput } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  editData?: {
    id: number;
    amount: number;
    category_id: number;
    note: string;
    date: string;
  };
}

export default function AddExpenseModal({ open, onClose, editData }: Props) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);

  useEffect(() => {
    if (open) {
      if (editData) {
        form.setFieldsValue({
          amount: editData.amount,
          category_id: editData.category_id,
          date: dayjs(editData.date),
          note: editData.note,
        });
      } else {
        form.resetFields();
      }
    }
  }, [open, editData, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      const input: AddExpenseInput = {
        amount: values.amount,
        category_id: values.category_id,
        date: values.date.format("YYYY-MM-DD"),
        note: values.note ?? "",
      };
      if (editData) {
        await updateExpense(editData.id, input);
        message.success("修改成功");
      } else {
        await addExpense(input);
        message.success("添加成功");
      }
      triggerRefresh();
      onClose();
    } catch (err) {
      // Form validation errors are handled by antd internally
      if (err && typeof err === "object" && "errorFields" in err) {
        return;
      }
      message.error("操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={editData ? "编辑支出" : "添加支出"}
      open={open}
      onOk={handleOk}
      onCancel={onClose}
      confirmLoading={loading}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ date: dayjs(today()) }}
      >
        <Form.Item
          name="amount"
          label="金额"
          rules={[
            { required: true, message: "请输入金额" },
            { type: "number", min: 0.01, message: "金额必须大于0" },
          ]}
        >
          <InputNumber
            prefix="¥"
            precision={2}
            min={0.01}
            style={{ width: "100%" }}
            placeholder="0.00"
          />
        </Form.Item>
        <Form.Item
          name="category_id"
          label="分类"
          rules={[{ required: true, message: "请选择分类" }]}
        >
          <CategoryPicker />
        </Form.Item>
        <Form.Item
          name="date"
          label="日期"
          rules={[{ required: true, message: "请选择日期" }]}
        >
          <DatePicker style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item name="note" label="备注">
          <Input.TextArea rows={2} placeholder="可选" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
