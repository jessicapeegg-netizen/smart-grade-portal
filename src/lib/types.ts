export interface SheetSource {
  id: string;
  spreadsheetId: string;
  url: string;
  title: string;
  subject: string;
  level: string;
  academicYear: string;
  term: string;
  teacher: string;
  enabled: boolean;
  addedAt: string;
  lastSyncedAt?: string;
}

export interface AssignmentScore {
  index: number;
  name: string;
  maxScore: number | null;
  score: string;
  submitted: boolean | null;
}

export interface StudentSubjectRecord {
  sheetId: string;
  spreadsheetId: string;
  sheetTitle: string;
  subject: string;
  level: string;
  academicYear: string;
  term: string;
  teacher: string;
  studentId: string;
  number: string;
  prefix: string;
  firstName: string;
  lastName: string;
  fullName: string;
  room: string;
  preMidterm: string;
  postMidterm: string;
  midtermExam: string;
  finalExam: string;
  totalScore: string;
  grade: string;
  attendanceRate: string;
  attendanceStatus: string;
  finalGrade: string;
  missingAssignments: string;
  assignments: AssignmentScore[];
  weights: {
    preMidterm: string;
    postMidterm: string;
    midtermExam: string;
    finalExam: string;
  };
}

export interface ParsedSheetData {
  source: SheetSource;
  fetchedAt: number;
  studentCount: number;
  rooms: string[];
  students: StudentSubjectRecord[];
}
