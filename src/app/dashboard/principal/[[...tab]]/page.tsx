"use client";

import React from "react";
import { getStaffAttendance } from "@/lib/store";
import TodayTab from "@/components/principal/TodayTab";
import StaffAttendanceTab from "@/components/principal/StaffAttendanceTab";
import FeesTab from "@/components/principal/FeesTab";
import ClassesTab from "@/components/principal/ClassesTab";
import StaffTab from "@/components/principal/StaffTab";
import StudentsTab from "@/components/principal/StudentsTab";
import TimetableTab from "@/components/principal/TimetableTab";
import AnnouncementsTab from "@/components/principal/AnnouncementsTab";
import SchoolSettingsTab from "@/components/principal/SchoolSettingsTab";
import UserSettingsTab from "@/components/UserSettingsTab";
import { usePrincipalPortal } from "@/components/principal/PrincipalPortalContext";

export default function PrincipalDashboardRoute() {
  const {
    activeTab,
    currentUser,
    setCurrentUser,
    isAccountant,
    school,
    schoolId,
    classesList,
    staffList,
    studentsList,
    announcementsList,
    attendanceAll,
    timetableSlots,
    schoolPeriods,
    schoolSubjects,
    staffAttDate,
    setStaffAttDate,
    staffAttToday,
    staffAttSelectedDate,
    setStaffAttSelectedDate,
    staffAttHistoryAll,
    feeMonth,
    setFeeMonth,
    feeYear,
    setFeeYear,
    currentMonthFees,
    feeInitialFilter,
    initialClassDrawer,
    setInitialClassDrawer,
    openAdmitSignal,
    setOpenAdmitSignal,
    setSelectedStudentModal,
    setSelectedStaffModal,
    activeCalendarMonth,
    refreshData,
    handleTabChange,
    showToast,
  } = usePrincipalPortal();

  return (
    <>
      {activeTab === "overview" && !isAccountant && (
        <TodayTab
          user={currentUser}
          school={school}
          studentsCount={studentsList.filter((s) => (s.status || "ACTIVE") === "ACTIVE").length}
          classes={classesList}
          staff={staffList}
          staffAttendanceToday={staffAttToday}
          studentAttendanceAll={attendanceAll}
          currentMonthFees={currentMonthFees}
          activeMonthLabel={activeCalendarMonth}
          timetableSlots={timetableSlots}
          periods={schoolPeriods}
          announcements={announcementsList}
          onNavigateTab={handleTabChange}
          onSelectClass={(cls) => {
            setInitialClassDrawer(cls);
            handleTabChange("classes");
          }}
          onShowToast={(msg) => showToast(msg)}
        />
      )}

      {activeTab === "staff-attendance" && !isAccountant && (
        <StaffAttendanceTab
          school={school}
          schoolId={schoolId}
          staff={staffList}
          selectedDate={staffAttDate}
          onDateChange={(d) => {
            setStaffAttDate(d);
            setStaffAttSelectedDate(getStaffAttendance(schoolId, d));
          }}
          recordsForDate={staffAttSelectedDate}
          allStaffAttendance={staffAttHistoryAll}
          onRefresh={() => refreshData(schoolId, staffAttDate)}
          onToast={showToast}
        />
      )}

      {activeTab === "fees" && (
        <FeesTab
          key={feeInitialFilter}
          school={school}
          schoolId={schoolId}
          currentUser={currentUser}
          classes={classesList}
          students={studentsList}
          feeMonth={feeMonth}
          feeYear={feeYear}
          onMonthYearChange={(m, y) => {
            setFeeMonth(m);
            setFeeYear(y);
          }}
          initialStatusFilter={feeInitialFilter}
          onOpenSettings={() => handleTabChange("settings")}
          onRefresh={() => refreshData(schoolId, staffAttDate)}
          onToast={showToast}
        />
      )}

      {activeTab === "classes" && !isAccountant && (
        <ClassesTab
          schoolId={schoolId}
          classes={classesList}
          students={studentsList}
          staff={staffList}
          attendanceAll={attendanceAll}
          currentMonthFees={currentMonthFees}
          initialClassDrawer={initialClassDrawer}
          onClearInitialDrawer={() => setInitialClassDrawer(null)}
          onSelectStudent={(st) => setSelectedStudentModal(st)}
          onRefresh={() => refreshData(schoolId, staffAttDate)}
          onToast={(msg) => showToast(msg)}
        />
      )}

      {activeTab === "staff" && !isAccountant && (
        <StaffTab
          school={school}
          schoolId={schoolId}
          staff={staffList}
          classes={classesList}
          timetableSlots={timetableSlots}
          staffAttendanceToday={staffAttToday}
          onSelectStaff={(member) => setSelectedStaffModal(member)}
          onRefresh={() => refreshData(schoolId, staffAttDate)}
          onToast={showToast}
        />
      )}

      {activeTab === "students" && !isAccountant && (
        <StudentsTab
          school={school}
          schoolId={schoolId}
          students={studentsList}
          classes={classesList}
          attendanceAll={attendanceAll}
          currentMonthFees={currentMonthFees}
          openAdmitSignal={openAdmitSignal}
          onClearAdmitSignal={() => setOpenAdmitSignal(false)}
          onSelectStudent={(st) => setSelectedStudentModal(st)}
          onRefresh={() => refreshData(schoolId, staffAttDate)}
          onToast={showToast}
        />
      )}

      {activeTab === "timetable" && !isAccountant && (
        <TimetableTab
          schoolId={schoolId}
          classes={classesList}
          staff={staffList}
          periods={schoolPeriods}
          subjects={schoolSubjects}
          slots={timetableSlots}
          onOpenSettingsPeriods={() => handleTabChange("settings")}
          onRefresh={() => refreshData(schoolId, staffAttDate)}
          onToast={(msg) => showToast(msg)}
        />
      )}

      {activeTab === "announcements" && !isAccountant && (
        <AnnouncementsTab
          school={school}
          schoolId={schoolId}
          announcements={announcementsList}
          students={studentsList}
          staff={staffList}
          classes={classesList}
          onRefresh={() => refreshData(schoolId, staffAttDate)}
          onToast={(msg) => showToast(msg)}
        />
      )}

      {activeTab === "settings" && !isAccountant && (
        <SchoolSettingsTab
          school={school}
          schoolId={schoolId}
          classes={classesList}
          periods={schoolPeriods}
          subjects={schoolSubjects}
          onRefresh={() => refreshData(schoolId, staffAttDate)}
          onToast={(msg) => showToast(msg)}
        />
      )}

      {activeTab === "profile" && (
        <UserSettingsTab
          currentUser={currentUser}
          onUserUpdate={(updated) => {
            setCurrentUser(updated);
            refreshData(schoolId, staffAttDate);
          }}
        />
      )}
    </>
  );
}
