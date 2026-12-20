"use client";

import React from "react";
import { markNotificationCategoryAsRead } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import TodayTab from "@/components/student/TodayTab";
import HomeworkTab from "@/components/student/HomeworkTab";
import FeesTab from "@/components/student/FeesTab";
import AttendanceTab from "@/components/student/AttendanceTab";
import TimetableTab from "@/components/student/TimetableTab";
import ResultsTab from "@/components/student/ResultsTab";
import NoticesTab from "@/components/student/NoticesTab";
import RemarksTab from "@/components/student/RemarksTab";
import MessagesTab from "@/components/student/MessagesTab";
import StudentSettingsTab from "@/components/student/StudentSettingsTab";
import { markParentChatRead } from "@/lib/studentData";
import { useStudentPortal } from "@/components/student/StudentPortalContext";

export default function StudentDashboardRoute() {
  const { isRtl } = useLanguage();
  const {
    activeTab,
    currentUser,
    currentStudent,
    studentClass,
    classLabel,
    school,
    staffList,
    attendanceRecords,
    homeworkList,
    completedHwIds,
    classTimetable,
    schoolPeriods,
    feeRecords,
    announcements,
    readAnnouncementIds,
    setReadAnnouncementIds,
    studentReports,
    readRemarkIds,
    setReadRemarkIds,
    examMarksList,
    setLastChatReadIso,
    textSize,
    setTextSize,
    classTeacherResolution,
    feePaySignal,
    setFeePaySignal,
    explainAbsenceDate,
    setExplainAbsenceDate,
    chatPrefill,
    setChatPrefill,
    setTeacherModalTarget,
    setReceiptModalRecord,
    setCurrentUser,
    refreshData,
    navigateToTab,
    handleToggleHomework,
    handleLogout,
    showToast,
  } = useStudentPortal();

  return (
    <>
      {activeTab === "overview" && (
        <TodayTab
          user={currentUser}
          student={currentStudent}
          studentClass={studentClass}
          school={school}
          attendanceRecords={attendanceRecords}
          homeworkList={homeworkList}
          completedHwIds={completedHwIds}
          classTimetable={classTimetable}
          schoolPeriods={schoolPeriods}
          feeRecords={feeRecords}
          announcements={announcements}
          readAnnouncementIds={readAnnouncementIds}
          studentReports={studentReports}
          examMarksList={examMarksList}
          classTeacherName={classTeacherResolution.teacherName}
          onToggleHomework={handleToggleHomework}
          onOpenExplainAbsence={(dateStr) => {
            setExplainAbsenceDate(dateStr);
            navigateToTab("attendance");
          }}
          onOpenPayModal={(rec) => {
            setFeePaySignal(rec);
            navigateToTab("fees");
          }}
          onOpenReceipt={(rec) => setReceiptModalRecord(rec)}
          onNavigateTab={navigateToTab}
        />
      )}

      {activeTab === "homework" && (
        <HomeworkTab
          user={currentUser}
          student={currentStudent}
          homeworkList={homeworkList}
          completedHwIds={completedHwIds}
          classTimetable={classTimetable}
          staffList={staffList}
          classTeacherName={classTeacherResolution.teacherName}
          onToggleHomework={handleToggleHomework}
          onOpenTeacherModal={(teacherId, teacherName) =>
            setTeacherModalTarget({ teacherId, teacherName })
          }
          onAskTeacherAboutHomework={(hw) => {
            setChatPrefill({
              text: isRtl
                ? `السلام علیکم، ${hw.title} (${hw.subject}) کے ہوم ورک کے بارے میں رہنمائی چاہیے۔`
                : `Assalam-o-Alaikum, I had a quick question about ${hw.subject} homework (${hw.title}).`,
              contextLabel: `${hw.subject} • ${hw.title}`,
            });
            navigateToTab("chat");
          }}
        />
      )}

      {activeTab === "timetable" && (
        <TimetableTab
          student={currentStudent}
          classLabel={classLabel}
          school={school}
          classTimetable={classTimetable}
          schoolPeriods={schoolPeriods}
          announcements={announcements}
          onOpenTeacherModal={(teacherId, teacherName) =>
            setTeacherModalTarget({ teacherId, teacherName })
          }
        />
      )}

      {activeTab === "attendance" && (
        <AttendanceTab
          user={currentUser}
          student={currentStudent}
          attendanceRecords={attendanceRecords}
          initialExplainDate={explainAbsenceDate}
          onConsumeExplainDate={() => setExplainAbsenceDate(null)}
          onLeaveSubmitted={() => refreshData(currentUser)}
          onShowToast={showToast}
        />
      )}

      {activeTab === "announcements" && (
        <NoticesTab
          user={currentUser}
          student={currentStudent}
          announcements={announcements}
          readAnnouncementIds={readAnnouncementIds}
          onReadStateChanged={(nextIds) => {
            setReadAnnouncementIds(nextIds);
            const readSet = new Set(nextIds);
            if (announcements.every((a) => readSet.has(a.id))) {
              markNotificationCategoryAsRead(
                currentUser.school_id,
                currentUser.role,
                currentUser.id,
                "ANNOUNCEMENT"
              );
            }
          }}
          onShowToast={showToast}
        />
      )}

      {activeTab === "reports" && (
        <RemarksTab
          user={currentUser}
          student={currentStudent}
          studentReports={studentReports}
          readRemarkIds={readRemarkIds}
          classTeacherName={classTeacherResolution.teacherName}
          onReadStateChanged={(nextIds) => {
            setReadRemarkIds(nextIds);
            const readSet = new Set(nextIds);
            if (studentReports.every((r) => readSet.has(r.id))) {
              markNotificationCategoryAsRead(
                currentUser.school_id,
                currentUser.role,
                currentUser.id,
                "REPORT"
              );
            }
          }}
          onOpenTeacherModal={(teacherId, teacherName) =>
            setTeacherModalTarget({ teacherId, teacherName })
          }
          onReplyToRemark={(rep) => {
            setChatPrefill({
              text: isRtl
                ? `السلام علیکم، "${rep.remarks}" پر آپ کی رائے کا شکریہ۔`
                : `Assalam-o-Alaikum, thank you for your remark ("${rep.remarks.slice(0, 60)}").`,
              contextLabel: rep.teacher_name || classTeacherResolution.teacherName,
            });
            navigateToTab("chat");
          }}
          onShowToast={showToast}
        />
      )}

      {activeTab === "exams" && (
        <ResultsTab
          schoolId={currentUser.school_id}
          student={currentStudent}
          classLabel={classLabel}
          examMarksList={examMarksList}
          onOpenHomeworkTab={() => navigateToTab("homework")}
        />
      )}

      {activeTab === "fees" && (
        <FeesTab
          user={currentUser}
          student={currentStudent}
          school={school}
          feeRecords={feeRecords}
          initialPayRecord={feePaySignal}
          onConsumePaySignal={() => setFeePaySignal(null)}
          onOpenReceipt={(rec) => setReceiptModalRecord(rec)}
          onFeeSubmitted={() => refreshData(currentUser)}
          onShowToast={showToast}
        />
      )}

      {activeTab === "chat" && (
        <MessagesTab
          user={currentUser}
          student={currentStudent}
          classTeacherName={classTeacherResolution.teacherName}
          classTeacherSubjects={classTeacherResolution.subjectsTaught}
          prefillMessage={chatPrefill}
          onConsumePrefill={() => setChatPrefill(null)}
          onOpenTeacherModal={() =>
            setTeacherModalTarget({
              teacherName: classTeacherResolution.teacherName,
            })
          }
          onMessagesRead={() => {
            const iso = markParentChatRead(currentUser.school_id, currentStudent.id);
            setLastChatReadIso(iso);
          }}
          onMessageSent={() => {
            const iso = markParentChatRead(currentUser.school_id, currentStudent.id);
            setLastChatReadIso(iso);
            refreshData(currentUser);
          }}
          onShowToast={showToast}
        />
      )}

      {activeTab === "settings" && (
        <StudentSettingsTab
          user={currentUser}
          student={currentStudent}
          classLabel={classLabel}
          textSize={textSize}
          onChangeTextSize={setTextSize}
          onUserUpdated={(updated) => setCurrentUser(updated)}
          onLogout={handleLogout}
          onShowToast={showToast}
        />
      )}
    </>
  );
}
