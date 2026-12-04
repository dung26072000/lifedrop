import type { Gender } from "@prisma/client";

/** Đầu phiếu in. Đổi đơn vị chỉ cần sửa ở đây. */
export const FORM_HEADER = {
  parent: "SỞ Y TẾ THÀNH PHỐ BẮC NINH",
  unit: "BỆNH VIỆN ĐA KHOA BẮC NINH SỐ 1",
  title: "PHIẾU ĐĂNG KÝ HIẾN MÁU TÌNH NGUYỆN",
};

/** Mã mẫu phiếu (in ở góc phiếu). */
export const FORM_CODE = "BM01 QTKT-HH";

export const COMMITMENT =
  "Tôi đã hiểu, trả lời trung thực những câu hỏi trên. Hôm nay, tôi hoàn toàn khỏe mạnh và sẵn sàng tham gia hiến máu tình nguyện. Nếu tôi phát hiện ra bất cứ thông tin gì liên quan tới an toàn cho đơn vị máu tôi đã hiến, tôi sẽ liên hệ ngay với quý bệnh viện để đảm bảo an toàn cho người nhận máu của tôi.";

export type Answer = "YES" | "NO";

export type Question = {
  key: string;
  text: string;
  /** Ô ghi thêm (vd. "Bệnh khác", "Khác (cụ thể)"). */
  detail?: { key: string; label: string };
  /** Câu trả lời cần bác sĩ chú ý; null = không cảnh báo. */
  alertOn: Answer | null;
};

export type Section = {
  n: number;
  /** Tiêu đề mục; null khi mục chỉ có một câu (câu hỏi chính là tiêu đề). */
  title: string | null;
  femaleOnly?: boolean;
  questions: Question[];
};

/**
 * Câu hỏi theo phiếu BM01 QTKT-HH, khung "Dành cho người hiến máu".
 * Mọi câu trả lời "Có" đều cần bác sĩ chú ý (theo yêu cầu của bệnh viện).
 */
export const SECTIONS: Section[] = [
  {
    n: 1,
    title: null,
    questions: [{ key: "q1", text: "Trước đây quý vị đã từng hiến máu chưa?", alertOn: "YES" }],
  },
  {
    n: 2,
    title: null,
    questions: [{ key: "q2", text: "Quý vị đã từng cho máu với họ tên nào khác không?", alertOn: "YES" }],
  },
  {
    n: 3,
    title: null,
    questions: [
      {
        key: "q3",
        text: "Từ nhỏ quý vị có bị các bệnh mãn tính: thấp khớp, đau dạ dày, viêm gan/vàng da, bệnh tim, huyết áp thấp/cao, bệnh thận, hen, ho kéo dài, bệnh máu, lao, ung thư…?",
        detail: { key: "q3_other", label: "Bệnh khác" },
        alertOn: "YES",
      },
    ],
  },
  {
    n: 4,
    title: "Trong vòng 6 tháng gần đây, quý vị có:",
    questions: [
      { key: "q4a", text: "Sút cân ≥ 4kg không rõ nguyên nhân", alertOn: "YES" },
      { key: "q4b", text: "Nổi hạch", alertOn: "YES" },
      { key: "q4c", text: "Chữa răng, châm cứu, phẫu thuật", alertOn: "YES" },
      { key: "q4d", text: "Xăm mình, xỏ lỗ tai…", alertOn: "YES" },
      { key: "q4e", text: "Được truyền máu hoặc các chế phẩm máu", alertOn: "YES" },
      { key: "q4f", text: "Sử dụng ma túy…", alertOn: "YES" },
      {
        key: "q4g",
        text: "Quan hệ tình dục với người nhiễm HIV hoặc người có hành vi nguy cơ lây nhiễm HIV",
        alertOn: "YES",
      },
      { key: "q4h", text: "Quan hệ tình dục với người cùng giới", alertOn: "YES" },
      { key: "q4i", text: "Tiêm vắc xin", alertOn: "YES" },
      { key: "q4j", text: "Đi vào các vùng có dịch bệnh lưu hành (sốt rét, bò điên…)", alertOn: "YES" },
    ],
  },
  {
    n: 5,
    title: "Trong vòng 01 tuần gần đây, quý vị có:",
    questions: [
      { key: "q5a", text: "Bị cúm, ho, nhức đầu, sốt…", alertOn: "YES" },
      { key: "q5b", text: "Dùng thuốc kháng sinh, Aspirin, Corticoid…", alertOn: "YES" },
      { key: "q5c", text: "Đến khám bác sĩ, làm xét nghiệm", alertOn: "YES" },
    ],
  },
  {
    n: 6,
    title: null,
    questions: [
      {
        key: "q6",
        text: "Quý vị hiện là đối tượng hưởng trợ cấp tàn tật hoặc nạn nhân chất độc màu da cam không?",
        alertOn: "YES",
      },
    ],
  },
  {
    n: 7,
    title: "Câu hỏi dành cho phụ nữ:",
    femaleOnly: true,
    questions: [{ key: "q7", text: "Quý vị hiện có thai hoặc nuôi con dưới 12 tháng tuổi?", alertOn: "YES" }],
  },
];

export const ALL_QUESTIONS = SECTIONS.flatMap((s) => s.questions);

/** Mục áp dụng cho người hiến (mục 7 chỉ dành cho nữ). */
export function sectionsFor(gender: Gender | null): Section[] {
  return gender == null ? SECTIONS : SECTIONS.filter((s) => !s.femaleOnly || gender === "FEMALE");
}

export type QuestionnaireData = {
  answers: Record<string, Answer>;
  details: Record<string, string>;
};

/** Đọc JSON trong DB về dạng an toàn (bỏ khoá lạ). */
export function readQuestionnaire(q: { answers: unknown; details: unknown }): QuestionnaireData {
  const a = (q.answers ?? {}) as Record<string, unknown>;
  const d = (q.details ?? {}) as Record<string, unknown>;
  const answers: Record<string, Answer> = {};
  const details: Record<string, string> = {};
  for (const item of ALL_QUESTIONS) {
    if (a[item.key] === "YES" || a[item.key] === "NO") answers[item.key] = a[item.key] as Answer;
    if (item.detail && typeof d[item.detail.key] === "string" && d[item.detail.key]) {
      details[item.detail.key] = d[item.detail.key] as string;
    }
  }
  return { answers, details };
}

/**
 * Kiểm tra form phiếu: trường `a_<mã>` = YES/NO, `d_<mã ô ghi thêm>` = chữ.
 * Mọi câu của các mục áp dụng đều bắt buộc.
 */
export function parseQuestionnaireForm(
  raw: Record<string, string>,
  gender: Gender,
): { ok: true; data: QuestionnaireData } | { ok: false; errors: Record<string, string> } {
  const answers: Record<string, Answer> = {};
  const details: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const s of sectionsFor(gender)) {
    for (const q of s.questions) {
      const v = raw[`a_${q.key}`];
      if (v === "YES" || v === "NO") answers[q.key] = v;
      else errors[`a_${q.key}`] = "Chọn Có hoặc Không";
      if (q.detail) {
        const text = (raw[`d_${q.detail.key}`] ?? "").trim().slice(0, 300);
        if (text) details[q.detail.key] = text;
      }
    }
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { answers, details } };
}

/** Giá trị ban đầu cho form từ phiếu đã lưu. */
export function questionnaireFormValues(data: QuestionnaireData | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!data) return out;
  for (const [k, v] of Object.entries(data.answers)) out[`a_${k}`] = v;
  for (const [k, v] of Object.entries(data.details)) out[`d_${k}`] = v;
  return out;
}

export type FlaggedAnswer = { key: string; label: string; text: string; answer: Answer; detail?: string };

/** Các câu trả lời cần bác sĩ chú ý (trả lời trùng `alertOn`). */
export function flaggedAnswers(data: QuestionnaireData): FlaggedAnswer[] {
  const out: FlaggedAnswer[] = [];
  for (const s of SECTIONS) {
    s.questions.forEach((q, i) => {
      const a = data.answers[q.key];
      if (!a || q.alertOn == null || a !== q.alertOn) return;
      out.push({
        key: q.key,
        label: s.questions.length > 1 ? `${s.n}.${i + 1}` : String(s.n),
        text: q.text,
        answer: a,
        detail: q.detail ? data.details[q.detail.key] : undefined,
      });
    });
  }
  return out;
}

export const ANSWER_LABEL: Record<Answer, string> = { YES: "Có", NO: "Không" };
