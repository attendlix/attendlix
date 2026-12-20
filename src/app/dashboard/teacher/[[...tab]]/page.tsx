"use client";

import React from "react";
import { markNotificationCategoryAsRead } from "@/lib/store";
import TodayTab from "@/components/teacher/TodayTab";
import AttendanceTab from "@/components/teacher/AttendanceTab";
import HomeworkTab from "@/components/teacher/HomeworkTab";
import ScheduleTab from "@/components/teacher/ScheduleTab";
import ExamMarksTab from "@/components/teacher/ExamMarksTab";
import ChatTab from "@/components/teacher/ChatTab";
import AnnouncementsTab from "@/components/teacher/AnnouncementsTab";
import TeacherSettingsTab from "@/components/teacher/TeacherSettingsTab";
import { markTeacherChatThreadRead } from "@/lib/teacherData";
import { useTeacherPortal } from "@/components/teacher/TeacherPortalContext";

export default function TeacherDashboardRoute() {
  const {
    activeTab,
    currentUser,
    setCurrentUser,
    school,
    classesList,
    activeStudents,
    teacherSchedule,
    schoolPeriods,
    schoolSubjects,
    announcements,
    readAnnouncementIds,
    setReadAnnouncementIds,
    todayStaffRecord,
    teacherStaffHistory,
    setLastReadChatMap,
    selectedClassId,
    setSelectedClassId,
    setSelectedStudentModal,
    isOnline,
    offlineBatchCount,
    offlineRecordCount,
    isSyncing,
    textSize,
    attInitialSubTab,
    setAttInitialSubTab,
    attOpenLeaveSignal,
    setAttOpenLeaveSignal,
    hwOpenFormSignal,
    setHwOpenFormSignal,
    examEntrySignal,
    setExamEntrySignal,
    chatStudentSignal,
    setChatStudentSignal,
    summary,
    studentLeaveMap,
    bumpDataVersion,
    refreshData,
    navigateToTab,
    handleCheckIn,
    handleCheckOut,
    handleSyncNow,
    handleLogout,
    showToast,
    applyTextSize,
  } = useTeacherPortal();

  return (
    <>
      {activeTab === "overview" && (
        <TodayTab
          user={currentUser}
          schoolId={currentUser.school_id}
          classesList={classesList}
          assignedClasses={summary.assignedClasses}
          activeStudents={activeStudents}
          rollCallQueue={summary.rollCallQueue}
          pendingMarksQueue={summary.pendingMarksQueue}
          unreadChatThreads={summary.unreadChatThreads}
          unreadAnnouncements={summary.unreadAnnouncements}
          allAnnouncements={announcements}
          overdueHomework={summary.overdueHomework}
          dueSoonHomework={summary.dueSoonHomework}
          teacherSchedule={teacherSchedule}
          schoolPeriods={schoolPeriods}
          schoolSubjects={schoolSubjects}
          todayStaffRecord={todayStaffRecord}
          teacherStaffHistory={teacherStaffHistory}
          isOnline={isOnline}
          offlineRecordCount={offlineRecordCount}
          onCheckIn={handleCheckIn}
          onCheckOut={handleCheckOut}
          onOpenRollCall={(classId) => {
            setSelectedClassId(classId);
            setAttInitialSubTab("class");
            navigateToTab("attendance");
          }}
          onOpenSchedule={() => navigateToTab("timetable")}
          onOpenHomework={(openForm) => {
            if (openForm) setHwOpenFormSignal(true);
            navigateToTab("homework");
          }}
          onOpenExamEntry={(entry) => {
            setExamEntrySignal(entry);
            navigateToTab("exams");
          }}
          onOpenChatThread={(studentId, classId) => {
            setSelectedClassId(classId);
            setChatStudentSignal({ studentId, classId });
            navigateToTab("messages");
          }}
          onOpenAnnouncements={() => navigateToTab("announcements")}
          onOpenMyAttendance={(openLeave) => {
            setAttInitialSubTab("personal");
            if (openLeave) setAttOpenLeaveSignal(true);
            navigateToTab("attendance");
          }}
          onNavigateTab={navigateToTab}
        />
      )}

      {activeTab === "attendance" && (
        <AttendanceTab
          user={currentUser}
          schoolName={school?.name || "Beacon Grammar School"}
          rollCallQueue={summary.rollCallQueue}
          selectedClassId={selectedClassId}
          onSelectClass={setSelectedClassId}
          activeStudents={activeStudents}
          studentLeaveMap={studentLeaveMap}
          isOnline={isOnline}
          initialSubTab={attInitialSubTab}
          initialOpenLeaveModal={attOpenLeaveSignal}
          onConsumeLeaveSignal={() => setAttOpenLeaveSignal(false)}
          onOpenStudentProfile={(st) => setSelectedStudentModal(st)}
          onAttendanceChanged={() => refreshData(currentUser)}
          onShowToast={showToast}
        />
      )}

      {activeTab === "homework" && (
        <HomeworkTab
          user={currentUser}
          assignedClasses={summary.assignedClasses}
          selectedClassId={selectedClassId}
          onSelectClass={setSelectedClassId}
          activeStudents={activeStudents}
          teacherSchedule={teacherSchedule}
          schoolSubjects={schoolSubjects}
          initialOpenForm={hwOpenFormSignal}
          onConsumeOpenFormSignal={() => setHwOpenFormSignal(false)}
          onHomeworkPosted={() => refreshData(currentUser)}
          onShowToast={showToast}
        />
      )}

      {activeTab === "timetable" && (
        <ScheduleTab
          user={currentUser}
          classesList={classesList}
          teacherSchedule={teacherSchedule}
          schoolPeriods={schoolPeriods}
          onOpenRollCall={(classId) => {
            setSelectedClassId(classId);
            setAttInitialSubTab("class");
            navigateToTab("attendance");
          }}
        />
      )}

      {activeTab === "exams" && (
        <ExamMarksTab
          user={currentUser}
          assignedClasses={summary.assignedClasses}
          selectedClassId={selectedClassId}
          onSelectClass={setSelectedClassId}
          activeStudents={activeStudents}
          pendingMarksQueue={summary.pendingMarksQueue}
          teacherSchedule={teacherSchedule}
          schoolSubjects={schoolSubjects}
          initialEntrySignal={examEntrySignal}
          onConsumeEntrySignal={() => setExamEntrySignal(null)}
          onOpenStudentProfile={(st) => setSelectedStudentModal(st)}
          onMarksSaved={() => refreshData(currentUser)}
          onShowToast={showToast}
          isOnline={isOnline}
        />
      )}

      {activeTab === "messages" && (
        <ChatTab
          user={currentUser}
          assignedClasses={summary.assignedClasses}
          selectedClassId={selectedClassId}
          onSelectClass={setSelectedClassId}
          activeStudents={activeStudents}
          unreadChatThreads={summary.unreadChatThreads}
          studentLeaveMap={studentLeaveMap}
          initialStudentSignal={chatStudentSignal}
          onConsumeStudentSignal={() => setChatStudentSignal(null)}
          onMarkThreadRead={(studentId) => {
            const nextMap = markTeacherChatThreadRead(
              currentUser.school_id,
              currentUser.id,
              studentId
            );
            setLastReadChatMap(nextMap);
          }}
          onMessageSent={() => refreshData(currentUser)}
          onShowToast={showToast}
        />
      )}

      {activeTab === "announcements" && (
        <AnnouncementsTab
          user={currentUser}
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
            bumpDataVersion();
          }}
          onShowToast={showToast}
        />
      )}

      {activeTab === "settings" && (
        <TeacherSettingsTab
          user={currentUser}
          assignedClasses={summary.assignedClasses}
          teacherSchedule={teacherSchedule}
          teacherStaffHistory={teacherStaffHistory}
          isOnline={isOnline}
          offlineBatchCount={offlineBatchCount}
          offlineRecordCount={offlineRecordCount}
          isSyncing={isSyncing}
          textSize={textSize}
          onChangeTextSize={applyTextSize}
          onSyncNow={() => handleSyncNow(currentUser, false)}
          onUserUpdated={(updated) => {
            setCurrentUser(updated);
            refreshData(updated);
          }}
          onLogout={handleLogout}
          onShowToast={showToast}
        />
      )}
    </>
  );
}
