import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import Layout from './Layout.tsx'
import Home from './components/Home.tsx'
import PropertySaleDeed from './components/PropertySaleDeed.tsx'
import EmploymentContract from './components/EmploymentContract.tsx'
import PersonalLoanAgreement from './components/PersonalLoanAgreement.tsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout/>,
    children: [
      {
        path: "",
        element: <Home/>
      },
      {
        path: "property-sale-deed",
        element: <PropertySaleDeed/>
      },
      {
        path: "employment-contract",
        element: <EmploymentContract/>
      },
      {
        path: "personal-loan-agreement",
        element: <PersonalLoanAgreement/>
      }
    ]
  }
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* <App /> */}
    <RouterProvider router={router}/>
  </StrictMode>,
)
