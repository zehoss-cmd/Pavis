import '../../../../../src/app/account/organizations/[id]/products/product-list-workspace.css';
import '../../../../../src/app/workspace-lightning.css';
import {
 CompactProductTable, ProductColumn, ProductComparisonCheck, ProductListWorkspace,
} from '../../../../../src/app/account/organizations/[id]/products/product-list-workspace';
import {productCompareCells} from '../../../../../src/domain/products/list-comparison';
import type {Product} from '../../../../../src/domain/products/validation';

const products:Product[]=[
 {id:'a',name:'가상 제품 A',launch_year:2020,revenue_year:2024,revenue_amount:0,revenue_currency:'KRW'},
 {id:'b',name:'가상 제품 B',launch_year:2021,revenue_year:2025,revenue_amount:100,revenue_currency:'USD'},
 {id:'c',name:'가상 제품 C',launch_year:2022,revenue_year:null,revenue_amount:null,revenue_currency:null},
 {id:'d',name:'가상 제품 D',launch_year:2023,revenue_year:2025,revenue_amount:25,revenue_currency:'EUR'},
];
export default function Page(){
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card patent-card">
  <h1>제품 자산 · 가상 데이터</h1>
  <ProductListWorkspace products={products.map(product=>({product,href:'#'+product.id}))}>
   <CompactProductTable>{products.map(product=>{
    const cells=productCompareCells(product);
    return <tr key={product.id}><td><ProductComparisonCheck product={product}/></td><th scope="row" id={product.id}><a data-product-row="true" href={'#'+product.id}>{product.name}</a></th>
     <ProductColumn field="launch">{cells.launch}</ProductColumn><ProductColumn field="year">{cells.year}</ProductColumn><ProductColumn field="amount">{cells.amount}</ProductColumn><ProductColumn field="currency">{cells.currency}</ProductColumn><td>평가 준비</td></tr>;
   })}</CompactProductTable>
  </ProductListWorkspace>
 </div></main></div></div>;
}
