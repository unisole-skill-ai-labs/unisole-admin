import React from "react";
import { useSelector } from "react-redux";
import InternshipCoursesManager from "../../components/pathways/InternshipCoursesManager";

export default function InternshipCoursesPage() {
  const baseUrl = useSelector((s: any) => s.settings.baseUrl);
  return <InternshipCoursesManager baseUrl={baseUrl} />;
}
