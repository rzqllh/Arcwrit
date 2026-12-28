import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{children:ReactNode;onRecover?:()=>void},{failed:boolean}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 recover=()=>{this.props.onRecover?.();this.setState({failed:false})}
 render(){if(!this.state.failed)return this.props.children;return <main className="studio-error-boundary" role="alert"><h1>Something went wrong</h1><p>Try opening the workspace again. Retrying does not clear your saved documents.</p><button type="button" onClick={this.recover}>Try again</button></main>}
}
