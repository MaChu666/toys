import { useEffect, useState } from "react";
import { Modal, Form, InputNumber, DatePicker, Input, Segmented, message } from "antd";
import dayjs from "dayjs";
import CategoryPicker from "./CategoryPicker";
import { addExpense, updateExpense } from "@/db/expenses";
import { addIncome, updateIncome } from "@/db/incomes";
import { useAppStore } from "@/stores/appStore";
import { today } from "@/lib/format";
import type { TransactionType, AddExpenseInput, AddIncomeInput } from "@/types";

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
  defaultType?: TransactionType;
}

export default function TransactionModal({ open, onClose, editData, defaultType = "expense" }: Props) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [txType, setTxType] = useState<TransactionType>(defaultType);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);

  useEffect(() => {
    if (open) {
      setTxType(defaultType);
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
  }, [open, editData, form, defaultType]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      const common = {
        amount: values.amount,
        category_id: values.category_id,
        date: values.date.format("YYYY-MM-DD"),
        note: values.note ?? "",
      };

      if (txType === "expense") {
        if (editData) {
          await updateExpense(editData.id, common as AddExpenseInput);
        } else {
          await addExpense(common as AddExpenseInput);
        }
      } else {
        if (editData) {
          await updateIncome(editData.id, common as AddIncomeInput);
        } else {
          await addIncome(common as AddIncomeInput);
        }
      }

      message.success(editData ? "修改成功" : "添加成功");
      triggerRefresh();
      onClose();
    } catch (err) {
      if (err && typeof err === "object" && "errorFields" in err) {
        return;
      }
      message.error("操作失败");
    } finally {
      setLoading(false);
    }
  };

  const title = editData
    ? (txType === "expense" ? "编辑支出" : "编辑收入")
    : (txType === "expense" ? "添加支出" : "添加收入");

  const amountColor = txType === "income" ? "#52c41a" : undefined;

  return (
    <Modal
      title={title}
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
        <Form.Item label="类型">
          <Segmented
            block
            value={txType}
            onChange={(val) => setTxType(val as TransactionType)}
            options={[
              { value: "expense", label: "支出" },
              { value: "income", label: "收入" },
            ]}
          />
        </Form.Item>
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
          <CategoryPicker type={txType} />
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
