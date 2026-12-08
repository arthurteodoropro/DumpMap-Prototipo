import Sidebar from './sidebar';
export default function AppLayout({children}:{children:React.ReactNode}){return <div className="shell"><Sidebar/><main className="main"><header className="topbar">Operação / DumpMap <span style={{float:'right'}}>Protótipo demonstrativo · dados ilustrativos</span></header><div className="content">{children}</div></main></div>}
