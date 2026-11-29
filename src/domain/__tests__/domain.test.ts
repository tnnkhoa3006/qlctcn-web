import test from "node:test";
import assert from "node:assert/strict";
import { GiaoDich } from "../GiaoDich";
import { NganSach } from "../NganSach";
import { DanhMuc } from "../DanhMuc";
import { NguoiDung } from "../NguoiDung";
import {
  CategorySummaryCsvExporter,
  TransactionCsvExporter,
} from "../BaoCao";
import { ForbiddenError, ValidationError } from "../../lib/errors";

test("GiaoDich enforces positive amount encapsulation", () => {
  assert.throws(
    () =>
      new GiaoDich({
        id: "1",
        amount: 0,
        type: "EXPENSE",
        occurredAt: new Date(),
        note: null,
        userId: "u1",
        categoryId: "c1",
      }),
    ValidationError
  );

  const tx = new GiaoDich({
    id: "1",
    amount: 50000,
    type: "EXPENSE",
    occurredAt: new Date("2026-11-29"),
    note: "  Ăn trưa  ",
    userId: "u1",
    categoryId: "c1",
  });
  assert.equal(tx.note, "Ăn trưa");
  assert.equal(tx.isExpense(), true);
  assert.throws(() => tx.updateAmount(-100), ValidationError);
  tx.updateAmount(75000);
  assert.equal(tx.amount, 75000);
});

test("NganSach evaluates SAFE, WARNING, and EXCEEDED statuses", () => {
  const budget = new NganSach({
    id: "b1",
    userId: "u1",
    categoryId: "c1",
    month: 11,
    year: 2026,
    limitAmount: 1000000,
    alertThreshold: 80,
  });

  assert.equal(budget.evaluateUsage(500000).status, "SAFE");
  assert.equal(budget.evaluateUsage(800000).status, "WARNING");
  const exceeded = budget.evaluateUsage(1200000);
  assert.equal(exceeded.status, "EXCEEDED");
  assert.equal(exceeded.remainingAmount, -200000);
});

test("DanhMuc prevents non-admin from editing system categories", () => {
  const sysCat = new DanhMuc({
    id: "c1",
    name: "Ăn uống",
    type: "EXPENSE",
    icon: "utensils",
    color: "#ef4444",
    isSystem: true,
    userId: null,
  });

  assert.throws(() => sysCat.ensureEditableBy("u1", "USER"), ForbiddenError);
  assert.doesNotThrow(() => sysCat.ensureEditableBy("admin1", "ADMIN"));
});

test("NguoiDung blocks locked accounts", () => {
  const locked = new NguoiDung({
    id: "u1",
    email: "a@b.com",
    fullName: "Test",
    role: "USER",
    isActive: false,
    currency: "VND",
    createdAt: new Date(),
  });
  assert.throws(() => locked.ensureActive(), ForbiddenError);
});

test("BaoCao polymorphic exporters output CSV with UTF-8 BOM and formula protection", () => {
  const txExporter = new TransactionCsvExporter();
  const txCsv = txExporter.xuatBaoCao([
    {
      occurredAt: new Date("2026-11-29"),
      type: "EXPENSE",
      categoryName: "Ăn uống",
      amount: 120000,
      note: "=SUM(A1:A2)",
    },
  ]);
  assert.ok(txCsv.startsWith("\uFEFF"));
  assert.ok(txCsv.includes("'=SUM(A1:A2)"));

  const catExporter = new CategorySummaryCsvExporter();
  const catCsv = catExporter.xuatBaoCao([
    {
      categoryName: "Ăn uống",
      type: "EXPENSE",
      totalAmount: 120000,
      transactionCount: 1,
      sharePercent: 100,
    },
  ]);
  assert.ok(catCsv.includes("100"));
});
