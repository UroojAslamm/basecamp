import { Sidebar } from "@/components/basecamp/Sidebar";
import { Header } from "@/components/basecamp/Header";
import RecordClient from "./RecordClient";
export default function Page(){return (<><Sidebar active="study"/><div className="pl-[220px] flex flex-col min-h-screen"><Header/><main className="flex-1 w-full bg-background min-h-0 px-gutter py-space-xl"><h1 className="font-headline-lg text-headline-lg mb-4">Record Lecture</h1><RecordClient/></main></div></>);}
