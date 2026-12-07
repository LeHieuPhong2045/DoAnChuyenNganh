import dotenv from "dotenv";
import mongoose from "mongoose";
import userModel from "./models/user.model";
import CourseModel from "./models/course.model";
import OrderModel from "./models/order.model";
import NotificationModel from "./models/notification.model";
import LayoutModel from "./models/layout.model";
import EssaySubmissionModel from "./models/essaySubmission.model";
import ChatHistoryModel from "./models/chatHistory.model";
import ActionLogModel from "./models/actionLog.model";

dotenv.config();

const DEFAULT_DB_URL = "mongodb://127.0.0.1:27017/english-lms";
const dbUrl = process.env.DB_URL?.trim() || DEFAULT_DB_URL;
const shouldReset = process.argv.includes("--reset");

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

async function upsertUser(data: {
  name: string;
  email: string;
  password: string;
  role: string;
  isVerified: boolean;
  isLocked: boolean;
  avatar: { public_id: string; url: string };
  createdAt?: Date;
}) {
  const existing = await userModel.findOne({ email: data.email });
  if (existing) {
    return existing;
  }
  const user = new userModel(data);
  await user.save();
  if (data.createdAt) {
    await userModel.updateOne({ _id: user._id }, { $set: { createdAt: data.createdAt } }, { timestamps: false });
  }
  return user;
}

async function seedLayouts() {
  await LayoutModel.findOneAndUpdate(
    { type: "Banner" },
    {
      type: "Banner",
      banner: {
        image: {
          public_id: "layout/banner-default",
          url: "/assets/banner.png",
        },
        title: "Làm chủ Tiếng Anh. Mở khóa tương lai.",
        subTitle:
          "Lộ trình tinh gọn, thực chiến cùng AI Tutor chấm bài Writing & luyện đề thông minh.",
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  await LayoutModel.findOneAndUpdate(
    { type: "Categories" },
    {
      type: "Categories",
      categories: [
        { title: "IELTS" },
        { title: "TOEIC" },
        { title: "Giao tiếp" },
        { title: "Ngữ pháp" },
      ],
    },
    { upsert: true, returnDocument: "after" }
  );

  await LayoutModel.findOneAndUpdate(
    { type: "FAQ" },
    {
      type: "FAQ",
      faq: [
        {
          question: "Tôi có thể học thử trước khi mua khóa học không?",
          answer:
            "Có. Hệ thống cung cấp khóa học miễn phí nền tảng và video học thử (Demo) ở từng khóa học để bạn trải nghiệm trước khi đăng ký.",
        },
        {
          question: "Tính năng AI chấm bài Writing hoạt động như thế nào?",
          answer:
            "Bạn chỉ cần nhập đề bài và bài viết tiếng Anh của mình, hệ thống AI sẽ phân tích lỗi ngữ pháp, gợi ý từ vựng tự nhiên hơn và đưa ra điểm số tham khảo theo thang IELTS.",
        },
        {
          question: "Sau khi thanh toán, tôi có được học trọn đời không?",
          answer:
            "Có. Khi đơn hàng được xác nhận thành công, khóa học sẽ được mở vĩnh viễn trong tài khoản cá nhân của bạn.",
        },
        {
          question: "Tôi có thể hỏi đáp trực tiếp với giảng viên không?",
          answer:
            "Trong mỗi bài giảng đều có mục Hỏi & Đáp (Q&A) để bạn đặt câu hỏi và nhận phản hồi trực tiếp từ giảng viên hoặc trợ giảng.",
        },
      ],
    },
    { upsert: true, returnDocument: "after" }
  );
}

async function seedCourses(reviewerUsers: { student1: any; student2: any; admin: any }) {
  const existingCount = await CourseModel.countDocuments();
  if (existingCount > 0 && !shouldReset) {
    console.log(`- Đã có ${existingCount} khóa học trong DB, bỏ qua bước tạo khóa học.`);
    return await CourseModel.find();
  }

  const coursesPayload = [
    {
      name: "IELTS Mastery 7.5+ (Full 4 Kỹ Năng)",
      description:
        "Khóa học toàn diện giúp bạn chinh phục band điểm IELTS 7.5+ từ nền tảng vững chắc. Tập trung chuyên sâu vào chiến lược Listening, Reading, cấu trúc ăn điểm Writing Task 1 & 2 và phản xạ Speaking tự nhiên.",
      categories: "IELTS",
      price: 1490000,
      estimatedPrice: 2490000,
      thumbnail: {
        public_id: "courses/ielts-mastery",
        url: "/assets/banner.png",
      },
      tags: "IELTS, Writing, Speaking, Listening, Reading",
      level: "Intermediate",
      demoUrl: "demo-ielts-mastery",
      benefits: [
        { title: "Nắm trọn bộ chiến lược làm bài cho cả 4 kỹ năng IELTS" },
        { title: "Kho bài mẫu Writing Task 1 & Task 2 band 8.0+ cập nhật mới nhất" },
        { title: "Luyện tập trắc nghiệm và chấm bài viết tự động bằng AI" },
      ],
      prerequisites: [
        { title: "Trình độ tiếng Anh cơ bản tương đương IELTS 4.5 - 5.0" },
        { title: "Cam kết dành ít nhất 45 phút mỗi ngày để thực hành" },
      ],
      ratings: 4.8,
      purchased: 128,
      reviews: [
        {
          user: {
            _id: reviewerUsers.student1._id,
            name: reviewerUsers.student1.name,
            email: reviewerUsers.student1.email,
            role: reviewerUsers.student1.role,
          },
          rating: 5,
          comment: "Lộ trình cực kỳ rõ ràng, phần Writing và AI chấm bài giúp mình tăng từ 5.5 lên 7.0 chỉ sau 2 tháng.",
          commentReplies: [
            {
              user: {
                _id: reviewerUsers.admin._id,
                name: reviewerUsers.admin.name,
                role: reviewerUsers.admin.role,
              },
              comment: "Cảm ơn bạn đã tin tưởng đồng hành cùng English LMS!",
              createdAt: daysAgo(5).toISOString(),
              updatedAt: daysAgo(5).toISOString(),
            },
          ],
        },
        {
          user: {
            _id: reviewerUsers.student2._id,
            name: reviewerUsers.student2.name,
            email: reviewerUsers.student2.email,
            role: reviewerUsers.student2.role,
          },
          rating: 4.5,
          comment: "Bài giảng ngắn gọn, dễ hiểu và có quiz ôn tập ngay sau mỗi video.",
          commentReplies: [],
        },
      ],
      courseData: [
        {
          title: "Bài 1: Tổng quan cấu trúc đề thi IELTS & Lộ trình 7.5+",
          description: "Phân tích tiêu chí chấm điểm của giám khảo và cách phân bổ thời gian hiệu quả.",
          videoUrl: "demo-ielts-lesson-1",
          videoSection: "Chương 1: Tư duy nền tảng & Chiến lược",
          videoLength: 18,
          videoPlayer: "vdocipher",
          suggestion: "Tải về bảng checklist tiêu chí chấm điểm và ghi chú mục tiêu band của bạn.",
          links: [
            { title: "IELTS Band Descriptors (PDF)", url: "https://ielts.org" },
            { title: "Bảng kế hoạch học 12 tuần", url: "https://english-lms.local/plan" },
          ],
          homework: "Viết một đoạn giới thiệu bản thân bằng tiếng Anh (100-150 từ) nêu rõ mục tiêu IELTS.",
          quizzes: [
            {
              question: "Tiêu chí nào KHÔNG nằm trong 4 tiêu chí chấm điểm IELTS Writing?",
              options: [
                "Task Achievement / Task Response",
                "Coherence and Cohesion",
                "Pronunciation & Intonation",
                "Grammatical Range and Accuracy",
              ],
              correctAnswer: "Pronunciation & Intonation",
              explanation: "Pronunciation là tiêu chí của kỹ năng Speaking, không phải Writing.",
            },
            {
              question: "Tổng thời gian làm bài thi IELTS Listening trên giấy là khoảng bao nhiêu phút (bao gồm chuyển đáp án)?",
              options: ["30 phút", "40 phút", "60 phút", "45 phút"],
              correctAnswer: "40 phút",
              explanation: "Bài nghe kéo dài khoảng 30 phút và thí sinh có thêm 10 phút chuyển đáp án.",
            },
          ],
          questions: [
            {
              user: {
                _id: reviewerUsers.student1._id,
                name: reviewerUsers.student1.name,
                email: reviewerUsers.student1.email,
              },
              comment: "Thầy ơi em nên luyện Reading hay Listening trước mỗi ngày ạ?",
              commentReplies: [
                {
                  user: {
                    _id: reviewerUsers.admin._id,
                    name: reviewerUsers.admin.name,
                    role: reviewerUsers.admin.role,
                  },
                  comment: "Bạn nên ưu tiên Listening vào buổi sáng khi đầu óc tỉnh táo nhất nhé.",
                  createdAt: daysAgo(10).toISOString(),
                  updatedAt: daysAgo(10).toISOString(),
                },
              ],
            },
          ],
        },
        {
          title: "Bài 2: Kỹ thuật Skimming & Scanning xử lý Passage dài",
          description: "Cách định vị từ khóa (Keywords) và tránh bẫy Paraphrase trong IELTS Reading.",
          videoUrl: "demo-ielts-lesson-2",
          videoSection: "Chương 2: IELTS Reading Chuyên Sâu",
          videoLength: 26,
          videoPlayer: "vdocipher",
          suggestion: "Thực hành bấm giờ tối đa 18 phút cho Passage 1.",
          links: [{ title: "Danh sách từ đồng nghĩa thường gặp", url: "https://english-lms.local/synonyms" }],
          homework: "Hoàn thành bài đọc Passage 1 và gạch chân các cặp từ paraphrase.",
          quizzes: [
            {
              question: "Mục đích chính của kỹ thuật Skimming là gì?",
              options: [
                "Tìm một con số hoặc tên riêng cụ thể",
                "Đọc lướt để nắm ý chính toàn bài",
                "Dịch từng câu sang tiếng Việt",
                "Học thuộc toàn bộ từ mới",
              ],
              correctAnswer: "Đọc lướt để nắm ý chính toàn bài",
              explanation: "Skimming giúp nắm bố cục và ý tổng quát, còn Scanning dùng để tìm chi tiết cụ thể.",
            },
          ],
          questions: [],
        },
        {
          title: "Bài 3: Cấu trúc viết mở bài & tổng quan (Overview) Task 1",
          description: "Công thức viết Overview súc tích, không bỏ sót đặc điểm nổi bật của biểu đồ.",
          videoUrl: "demo-ielts-lesson-3",
          videoSection: "Chương 3: IELTS Writing Task 1 & 2",
          videoLength: 24,
          videoPlayer: "vdocipher",
          suggestion: "Sử dụng công cụ AI Writing để chấm thử ngay đoạn Overview vừa viết.",
          links: [],
          homework: "Viết Introduction và Overview cho biểu đồ Line Graph dân số 2000-2025.",
          quizzes: [
            {
              question: "Trong IELTS Writing Task 1, phần Overview nên bao gồm yếu tố nào?",
              options: [
                "Số liệu chi tiết của từng năm",
                "Quan điểm cá nhân về nguyên nhân số liệu",
                "Xu hướng chung và điểm nổi bật nhất",
                "Kết luận nhắc lại đề bài",
              ],
              correctAnswer: "Xu hướng chung và điểm nổi bật nhất",
              explanation: "Overview chỉ tóm tắt xu hướng chính và điểm cao/thấp nhất, không đưa số liệu chi tiết.",
            },
          ],
          questions: [],
        },
      ],
    },
    {
      name: "TOEIC 800+ Thực Chiến (Listening & Reading)",
      description:
        "Hệ thống hóa toàn bộ bẫy đề thi TOEIC Format mới nhất, giúp bạn tăng tốc độ đọc Part 7 và làm chủ Part 1-4 Listening để đạt 800+ điểm nhanh chóng.",
      categories: "TOEIC",
      price: 990000,
      estimatedPrice: 1690000,
      thumbnail: {
        public_id: "courses/toeic-800",
        url: "/assets/business-img.png",
      },
      tags: "TOEIC, Listening, Reading, Business English",
      level: "Intermediate",
      demoUrl: "demo-toeic-800",
      benefits: [
        { title: "Nhận diện 100% dạng câu hỏi ngữ pháp Part 5 trong 10 giây" },
        { title: "Rèn phản xạ nghe đa giọng Anh - Mỹ - Úc - Canada" },
      ],
      prerequisites: [
        { title: "Biết các thì cơ bản và khoảng 500 từ vựng thông dụng" },
      ],
      ratings: 4.7,
      purchased: 95,
      reviews: [
        {
          user: {
            _id: reviewerUsers.student2._id,
            name: reviewerUsers.student2.name,
            email: reviewerUsers.student2.email,
            role: reviewerUsers.student2.role,
          },
          rating: 5,
          comment: "Mẹo giải Part 5 & Part 6 cực kỳ thực chiến, tiết kiệm rất nhiều thời gian làm bài.",
          commentReplies: [],
        },
      ],
      courseData: [
        {
          title: "Bài 1: Mẹo nghe tranh Part 1 & Tránh bẫy đồng âm Part 2",
          description: "Phân biệt thì hiện tại tiếp diễn bị động và các câu trả lời gián tiếp trong Part 2.",
          videoUrl: "demo-toeic-lesson-1",
          videoSection: "Phần 1: TOEIC Listening",
          videoLength: 20,
          videoPlayer: "vdocipher",
          suggestion: "Nghe lại 2 lần không nhìn transcript trước khi kiểm tra đáp án.",
          links: [],
          homework: "Luyện 30 câu Part 2 tốc độ 1.1x.",
          quizzes: [
            {
              question: "Trong TOEIC Part 2, câu hỏi bắt đầu bằng 'Why don't we...' thường mang ý nghĩa gì?",
              options: [
                "Hỏi lý do phủ định",
                "Đưa ra lời đề nghị / gợi ý",
                "Phàn nàn về sự cố",
                "Hỏi về thời gian",
              ],
              correctAnswer: "Đưa ra lời đề nghị / gợi ý",
              explanation: "'Why don't we + V...' là cấu trúc gợi ý cùng làm việc gì đó.",
            },
          ],
          questions: [],
        },
        {
          title: "Bài 2: Chiến thuật giải nhanh Từ loại & Mệnh đề quan hệ Part 5",
          description: "Nhìn trước nhìn sau chỗ trống để chọn đúng danh, động, tính, trạng từ.",
          videoUrl: "demo-toeic-lesson-2",
          videoSection: "Phần 2: TOEIC Reading",
          videoLength: 25,
          videoPlayer: "vdocipher",
          suggestion: "Không dịch cả câu nếu có thể xác định từ loại ngay lập tức.",
          links: [],
          homework: "Làm 40 câu trắc nghiệm Part 5 trong vòng 15 phút.",
          quizzes: [
            {
              question: "The new marketing strategy proved _______ effective in boosting quarterly sales.",
              options: ["remark", "remarkable", "remarkably", "remarkableness"],
              correctAnswer: "remarkably",
              explanation: "Cần một trạng từ (remarkably) để bổ nghĩa cho tính từ 'effective'.",
            },
          ],
          questions: [],
        },
      ],
    },
    {
      name: "Tiếng Anh Giao Tiếp Công Sở Từ A-Z",
      description:
        "Khóa học thực hành giao tiếp chuyên nghiệp trong môi trường doanh nghiệp: viết email, họp online, thuyết trình và phỏng vấn tiếng Anh tự tin.",
      categories: "Giao tiếp",
      price: 790000,
      estimatedPrice: 1290000,
      thumbnail: {
        public_id: "courses/business-communication",
        url: "/assets/banner.png",
      },
      tags: "Communication, Office, Interview, Email",
      level: "Beginner",
      demoUrl: "demo-giao-tiep-cong-so",
      benefits: [
        { title: "50+ mẫu câu chuẩn dùng ngay trong cuộc họp và email công việc" },
        { title: "Cải thiện ngữ điệu tự nhiên và sự tự tin khi nói" },
      ],
      prerequisites: [{ title: "Không yêu cầu đầu vào, phù hợp người mất gốc muốn giao tiếp lại" }],
      ratings: 4.9,
      purchased: 210,
      reviews: [],
      courseData: [
        {
          title: "Bài 1: Small Talk & Mở đầu cuộc họp chuyên nghiệp",
          description: "Cách chào hỏi tự nhiên và dẫn dắt vào nội dung chính của buổi họp.",
          videoUrl: "demo-comm-lesson-1",
          videoSection: "Module 1: Giao tiếp hàng ngày nơi công sở",
          videoLength: 16,
          videoPlayer: "vdocipher",
          suggestion: "Luyện đọc to theo kỹ thuật Shadowing 10 phút mỗi ngày.",
          links: [],
          homework: "Ghi âm đoạn mở đầu cuộc họp dài 1 phút.",
          quizzes: [
            {
              question: "Câu nào lịch sự nhất để bắt đầu cuộc họp trực tuyến?",
              options: [
                "Let's finish this quickly.",
                "Thank you everyone for joining today. Shall we get started?",
                "Why are you late?",
                "Talk now please.",
              ],
              correctAnswer: "Thank you everyone for joining today. Shall we get started?",
              explanation: "Cấu trúc cảm ơn mọi người tham dự và mời bắt đầu rất lịch sự, chuyên nghiệp.",
            },
          ],
          questions: [],
        },
      ],
    },
    {
      name: "Nền Tảng Ngữ Pháp & Phát Âm Chuẩn IPA (Miễn Phí)",
      description:
        "Khóa học miễn phí giúp bạn xây lại gốc rễ 44 âm IPA, trọng âm từ và 12 thì tiếng Anh cốt lõi một cách dễ hiểu và trực quan nhất.",
      categories: "Ngữ pháp",
      price: 0,
      estimatedPrice: 490000,
      thumbnail: {
        public_id: "courses/grammar-ipa-free",
        url: "/assets/business-img.png",
      },
      tags: "Grammar, IPA, Pronunciation, Free",
      level: "Beginner",
      demoUrl: "demo-grammar-ipa",
      benefits: [
        { title: "Phát âm chuẩn 44 âm quốc tế IPA, nghe và nói rõ ràng hơn" },
        { title: "Hiểu bản chất 12 thì tiếng Anh không cần học vẹt" },
      ],
      prerequisites: [{ title: "Phù hợp cho tất cả học viên mới bắt đầu" }],
      ratings: 5.0,
      purchased: 540,
      reviews: [],
      courseData: [
        {
          title: "Bài 1: Làm chủ 12 nguyên âm đơn trong bảng IPA",
          description: "Phân biệt cặp âm dài - âm ngắn dễ nhầm lẫn như /iː/ và /ɪ/, /uː/ và /ʊ/.",
          videoUrl: "demo-ipa-lesson-1",
          videoSection: "Chương 1: Phát âm chuẩn IPA",
          videoLength: 15,
          videoPlayer: "vdocipher",
          suggestion: "Sử dụng gương quan sát khẩu hình miệng khi luyện tập.",
          links: [],
          homework: "Đọc to danh sách 20 cặp từ tối thiểu (minimal pairs).",
          quizzes: [
            {
              question: "Từ nào chứa nguyên âm dài /iː/?",
              options: ["sit", "sheep", "ship", "bit"],
              correctAnswer: "sheep",
              explanation: "'sheep' phát âm là /ʃiːp/ với nguyên âm dài /iː/.",
            },
          ],
          questions: [],
        },
      ],
    },
  ];

  const createdCourses = [];
  for (let i = 0; i < coursesPayload.length; i++) {
    const course = await CourseModel.create(coursesPayload[i]);
    const createdAt = daysAgo((coursesPayload.length - i) * 20);
    await CourseModel.updateOne({ _id: course._id }, { $set: { createdAt } }, { timestamps: false });
    createdCourses.push(course);
  }
  return createdCourses;
}

async function seedDatabase() {
  console.log(`Đang kết nối MongoDB: ${dbUrl}`);
  await mongoose.connect(dbUrl);
  console.log("Kết nối MongoDB thành công.");

  if (shouldReset) {
    console.log("Chế độ --reset: đang xóa dữ liệu cũ trong tất cả collections...");
    await Promise.all([
      userModel.deleteMany({}),
      CourseModel.deleteMany({}),
      OrderModel.deleteMany({}),
      NotificationModel.deleteMany({}),
      LayoutModel.deleteMany({}),
      EssaySubmissionModel.deleteMany({}),
      ChatHistoryModel.deleteMany({}),
      ActionLogModel.deleteMany({}),
    ]);
  }

  // 1. Users
  const admin = await upsertUser({
    name: "Quản trị viên LMS",
    email: "admin@englishlms.vn",
    password: "Password123!",
    role: "admin",
    isVerified: true,
    isLocked: false,
    avatar: { public_id: "avatars/admin", url: "/assets/client-1.jpg" },
    createdAt: daysAgo(90),
  });

  const student1 = await upsertUser({
    name: "Nguyễn Minh Anh",
    email: "hocvien1@englishlms.vn",
    password: "Password123!",
    role: "user",
    isVerified: true,
    isLocked: false,
    avatar: { public_id: "avatars/student1", url: "/assets/client-2.jpg" },
    createdAt: daysAgo(60),
  });

  const student2 = await upsertUser({
    name: "Trần Hoàng Nam",
    email: "hocvien2@englishlms.vn",
    password: "Password123!",
    role: "user",
    isVerified: true,
    isLocked: false,
    avatar: { public_id: "avatars/student2", url: "/assets/client-3.jpg" },
    createdAt: daysAgo(30),
  });

  const lockedStudent = await upsertUser({
    name: "Tài khoản Demo Bị Khóa",
    email: "locked@englishlms.vn",
    password: "Password123!",
    role: "user",
    isVerified: true,
    isLocked: true,
    avatar: { public_id: "avatars/locked", url: "/assets/client-1.jpg" },
    createdAt: daysAgo(15),
  });

  // 2. Layouts (Banner, Categories, FAQ)
  await seedLayouts();

  // 3. Courses
  const courses = await seedCourses({ student1, student2, admin });
  const ieltsCourse = courses[0];
  const toeicCourse = courses[1] || courses[0];
  const commCourse = courses[2] || courses[0];

  // Attach purchased courses & progress to demo students if empty
  if (student1.courses.length === 0 && ieltsCourse && commCourse) {
    const firstLessonId = (ieltsCourse.courseData[0] as any)?._id?.toString();
    await userModel.updateOne(
      { _id: student1._id },
      {
        $set: {
          courses: [{ courseId: ieltsCourse._id.toString() }, { courseId: commCourse._id.toString() }],
          courseProgress: firstLessonId
            ? [{ courseId: ieltsCourse._id.toString(), completedVideos: [firstLessonId] }]
            : [],
        },
      }
    );
  }

  if (student2.courses.length === 0 && toeicCourse) {
    await userModel.updateOne(
      { _id: student2._id },
      {
        $set: {
          courses: [{ courseId: toeicCourse._id.toString() }],
          courseProgress: [],
        },
      }
    );
  }

  // 4. Orders (spread across months for analytics charts)
  const existingOrders = await OrderModel.countDocuments();
  if (existingOrders === 0) {
    const ordersSeed = [
      {
        courseId: ieltsCourse._id.toString(),
        userId: student1._id.toString(),
        status: "Success",
        paymentInfo: { method: "MoMo", transId: "MOMO20260001", amount: ieltsCourse.price },
        createdAt: daysAgo(55),
      },
      {
        courseId: commCourse._id.toString(),
        userId: student1._id.toString(),
        status: "Success",
        paymentInfo: { method: "MoMo", transId: "MOMO20260002", amount: commCourse.price },
        createdAt: daysAgo(28),
      },
      {
        courseId: toeicCourse._id.toString(),
        userId: student2._id.toString(),
        status: "Success",
        paymentInfo: { method: "MoMo", transId: "MOMO20260003", amount: toeicCourse.price },
        createdAt: daysAgo(12),
      },
      {
        courseId: ieltsCourse._id.toString(),
        userId: student2._id.toString(),
        status: "Pending",
        paymentInfo: { method: "MoMo", transId: "MOMO20260004", amount: ieltsCourse.price },
        createdAt: daysAgo(2),
      },
      {
        courseId: toeicCourse._id.toString(),
        userId: student1._id.toString(),
        status: "Expired",
        paymentInfo: { method: "MoMo", transId: "MOMO20260005", amount: toeicCourse.price },
        createdAt: daysAgo(40),
      },
    ];

    for (const item of ordersSeed) {
      const order = await OrderModel.create({
        courseId: item.courseId,
        userId: item.userId,
        status: item.status,
        paymentInfo: item.paymentInfo,
      });
      await OrderModel.updateOne({ _id: order._id }, { $set: { createdAt: item.createdAt } }, { timestamps: false });
    }
  }

  // 5. Notifications
  if ((await NotificationModel.countDocuments()) === 0) {
    await NotificationModel.insertMany([
      {
        title: "Đơn hàng mới",
        message: `${student1.name} đã đăng ký thành công khóa học ${ieltsCourse.name}`,
        status: "read",
      },
      {
        title: "Câu hỏi mới",
        message: `${student1.name} vừa đặt câu hỏi trong bài học ${ieltsCourse.courseData[0]?.title}`,
        status: "unread",
      },
      {
        title: "Đánh giá khóa học mới",
        message: `${student2.name} đã đánh giá 5 sao cho khóa học ${toeicCourse.name}`,
        status: "unread",
      },
    ]);
  }

  // 6. Essay Submissions (AI Writing)
  if ((await EssaySubmissionModel.countDocuments()) === 0) {
    await EssaySubmissionModel.create({
      userId: student1._id.toString(),
      originalContent:
        "Nowadays, many people prefer studying English online because it save time and money. In my opinion, online learning is very convenient for student who have busy schedule.",
      errorsDetected:
        "1. 'it save time' -> thiếu 's' cho ngôi thứ 3 số ít ('it saves time').\n2. 'for student who have' -> thiếu mạo từ hoặc dạng số nhiều ('for students who have').\n3. 'busy schedule' -> thiếu mạo từ 'a' ('a busy schedule').",
      suggestedFixes:
        "Nowadays, a growing number of learners prefer studying English online as it saves both time and money. From my perspective, e-learning offers exceptional convenience for students with hectic schedules.",
      referenceScore: 6.5,
    });
  }

  // 7. Chat History (AI Tutor)
  if ((await ChatHistoryModel.countDocuments()) === 0) {
    await ChatHistoryModel.create([
      {
        userId: student1._id.toString(),
        question: "Phân biệt cách dùng 'affect' và 'effect' giúp mình với!",
        response:
          "**Affect** thường là **động từ** (tác động, ảnh hưởng đến), ví dụ: *The weather affects my mood.* Còn **Effect** thường là **danh từ** (kết quả, sự ảnh hưởng), ví dụ: *The new policy had a positive effect.*",
      },
      {
        userId: student2._id.toString(),
        question: "Mẹo phân biệt 'since' và 'for' trong thì hiện tại hoàn thành?",
        response:
          "Bạn dùng **since + mốc thời gian** (since 2020, since Monday) và **for + khoảng thời gian** (for 3 years, for 2 hours).",
      },
    ]);
  }

  // 8. Action Logs
  if ((await ActionLogModel.countDocuments()) === 0) {
    await ActionLogModel.create({
      adminId: admin._id.toString(),
      targetUserId: lockedStudent._id.toString(),
      action: "LOCK_USER",
      reason: "Tài khoản mẫu phục vụ kiểm thử tính năng khóa/mở khóa người dùng.",
    });
  }

  const summary = {
    users: await userModel.countDocuments(),
    courses: await CourseModel.countDocuments(),
    orders: await OrderModel.countDocuments(),
    layouts: await LayoutModel.countDocuments(),
    notifications: await NotificationModel.countDocuments(),
    essaySubmissions: await EssaySubmissionModel.countDocuments(),
    chatHistories: await ChatHistoryModel.countDocuments(),
    actionLogs: await ActionLogModel.countDocuments(),
  };

  console.log("Seed dữ liệu hoàn tất:", summary);
  await mongoose.disconnect();
}

seedDatabase().catch(async (error) => {
  console.error("Lỗi khi seed CSDL:", error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
