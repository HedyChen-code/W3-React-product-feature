import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import * as bootstrap from 'bootstrap';
import "./sass/all.scss";

const API_BASE = import.meta.env.VITE_API_BASE;
const API_PATH = import.meta.env.VITE_API_PATH;

const INITIAL_TEMPLATE_DATA = {
  id: "",
  imageUrl: "",
  title: "",
  category: "",
  unit: "",
  origin_price: "",
  price: "",
  description: "",
  content: {
    story_title: "",
    story_content: ""
  },
  is_enabled: false,
  imagesUrl: [],
};

function AppLv3 () {
  // modal 相關
  const productModalRef = useRef(null);
  const [ modalType, setModalType ]= useState(''); // "create"/"edit"/"delete"
  const [ templateData, setTemplateData ] = useState(INITIAL_TEMPLATE_DATA);


  const [ formData, setFormData ] = useState({
    username: "lifesunny719@gmail.com",
    password: ""
  });

  const [ isAuth, setIsAuth ] = useState(false);
  const [ products, setProducts ] = useState([]);

  const openModal = (type, product) => {
    // 設定 Modal 資料內容
    setTemplateData((prevData) => ({
      ...prevData, 
      ...product
    }));
    console.log(product)
    // 設定 Modal 類型並顯示
    productModalRef.current.show();
    setModalType(type);
  }

  const closeModal = () => {
    productModalRef.current.hide();
  }

  const handleModalInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setTemplateData( prevData => {
      if ( name === "story_title" || name === "story_content") {
        return {
          ...prevData,
          content: {
            ...(prevData.content || {}),
            [name]: value,
          }
        }
      }
      return{
        ...prevData,
      [name]: type === "checkbox" ? checked :  value,
      }
    });
  };

  const handleModalImageChange = (index, value) => {
    // React 不能直接修改 state -> 先將原陣列複製，並在新陣列上修改值，最後使用新陣列覆蓋原陣列內容，以達到修改狀態的目的
    setTemplateData( prevData => {
      const newImages = [ ...prevData.imagesUrl ]; // 複製原陣列
      newImages[index] = value; // 更新特定索引

      // 填寫最後一個空輸入框時，自動新增空白輸入框
      if (
        value !== "" && 
        index === newImages.length - 1 &&
        newImages.length < 5
      ) {
        newImages.push("");
      }

      // 清空輸入框時，移除最後的空白輸入框
      if (
        value === "" && 
        newImages.length > 1 &&
        newImages[newImages.length - 1] === ""
      ) {
        newImages.pop();
      }

      return { ...prevData, imagesUrl: newImages }; // 回傳新狀態
    })
  };

  const handleAddImage = () => {
    setTemplateData( prevData => {
      return {
        ...prevData,
        imagesUrl: [ ...prevData.imagesUrl, ""]
      };
    });
  };

  const handleRemoveImage = () => {
    setTemplateData( prevData => {
      const newImages = [ ...prevData.imagesUrl];
      newImages.pop();
      return { ...prevData, imagesUrl: newImages };
    });
  };

  const updateProduct = async (id) => {
    // 新增產品
    let url = `${API_BASE}/api/${API_PATH}/admin/product`;
    let method = 'post';

    // 編輯產品
    if (modalType === 'edit') {
      url = `${API_BASE}/api/${API_PATH}/admin/product/${id}`;
      method = 'put';
    }

    const productData = {
      data: {
        ...templateData,
        origin_price: Number(templateData.origin_price),
        price: Number(templateData.price),
        is_enabled: templateData.is_enabled ? 1 : 0,
        imagesUrl: [ ...templateData.imagesUrl.filter( url => url !== "") ],
      }
    }

    try {
      const response = await axios[method](url, productData);
      getProducts();
      closeModal();
    } catch (error) {
      alert(error.message);
    }
  }

  const deleteProduct = async (id) => {
    try {
      const response = await axios.delete(`${API_BASE}/api/${API_PATH}/admin/product/${id}`);
      console.log(response.data);
      getProducts();
      closeModal();
    } catch (error) {
      alert(error.response);
    }
  }
      
  const logout = async () => {
    try {
      const response = await axios.post(`${API_BASE}/logout`);
      setIsAuth(false);
    } catch (error) {
      console.log(error)
      alert('登出失敗：' + error?.response?.data?.message || error.message);
    }
    
  }

  // 檢查管理員權限
  const checkAdmin = async () => {
    try {
      const response = await axios.post(`${API_BASE}/api/user/check`);
      setIsAuth(true);
      getProducts();
    } catch (error) {
      console.log('權限檢查失敗：', error.response?.data?.message);
      setIsAuth(false);
    }
  }

  // 頁面載入 -> 啟動 useEffect -> 從 cookie 中讀取 token -> 檢查管理員權限
  useEffect(() => {
    // 檢查登入狀態
    const token = document.cookie.replace(
      /(?:(?:^|.*;\s*)jiaToken\s*\=\s*([^;]*).*$)|^.*$/,
      "$1",);
    console.log(token);
    
    if (token) {
      axios.defaults.headers.common.Authorization = token;
    }

    // const myModalAlternative = new bootstrap.Modal('#myModal', options)
    productModalRef.current  = new bootstrap.Modal('#productModal');

    // Modal 關閉時自動移除焦點
    document
      .querySelector('#productModal')
      .addEventListener('hide.bs.modal', () => {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      });

    // 檢查管理員權限並載入資料
    checkAdmin();

  }, []);
  
  const getProducts = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/${API_PATH}/admin/products`)
      setProducts(response.data.products);
    } catch (error) {
      console.error(error?.response?.data?.message);
    }
    
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(`${API_BASE}/admin/signin`, formData);
      const { expired, token } = response.data;
      // MDN: document.cookie = "someCookieName=true; expires=Fri, 31 Dec 9999 23:59:59 GMT; path=/";
      document.cookie = `jiaToken=${token}; expires=${new Date(expired)};`;
      axios.defaults.headers.common.Authorization = token;

      getProducts();
      setIsAuth(true);

    } catch (error) {
      alert('登入失敗：' + error?.response?.data?.message);
    }
  }
  
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // React 自動傳入當前 state 值 setState((當前狀態) => (新狀態))
    setFormData(prevData => ({
      ...prevData,
      [name]: value
    }))
  }

  return (
    <>
      {!isAuth ? (
        // 未登入 -> 顯示登入頁
        <div className="container text-center min-vh-100">
          <div className="row login d-flex flex-column justify-content-center align-items-center min-vh-100">
            <h1 className="h3 mb-3 font-weight-normal">請先登入</h1>
            <div className="col-md-8">
              <form id="form" 
                className="w-100 mx-auto p-3 col-md-6 col-lg-4"
                style={{ maxWidth: "350px" }}
                onSubmit={ handleSubmit }
                >
                <div className="form-floating mb-3">
                  <input 
                    type="email"
                    className="form-control"
                    id="username"
                    name="username"
                    placeholder="test@example.com"
                    value={ formData.username }
                    onChange={ handleInputChange }
                    required
                    autoFocus />
                  <label htmlFor="username">Email address</label>
                </div>
                <div className="form-floating mb-3">
                  <input 
                    type="password"
                    className="form-control"
                    id="password"
                    name="password"
                    placeholder="Password"
                    value={ formData.password }
                    onChange={ handleInputChange }
                    required />
                  <label htmlFor="password">Password</label>
                </div>
                <button type="submit" className="btn btn-primary w-100 mt-3">登入</button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        // 已登入 -> 顯示後台產品列表頁
      <>
        <nav className="border py-3">
          <div className="container">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              id="logout"
              onClick={ logout }
              onMouseEnter={(e) => e.target.style.color = "#f8f9fa"}
              onMouseLeave={(e) => e.target.style.color = ""}
            >
              登出
            </button>
          </div>
        </nav>
        <div className="container text-center">
          <h2 className="h3 mx-auto my-3">產品列表</h2>
          <div className="d-flex">
            <button
              type="button"
              className="btn btn-primary btn-sm px-3 py-2 ms-auto mb-3"
              onClick={ () => openModal("create", INITIAL_TEMPLATE_DATA) }
            >建立新的商品</button>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>分類</th>
                <th>產品名稱</th>
                <th>原價</th>
                <th>售價</th>
                <th>是否啟用</th>
                <th>編輯</th>
              </tr>
            </thead>
            <tbody>
              { products && products.length > 0 ? (
                products.map( product => (
                  <tr key={product.id}>
                    <td>{ product.category}</td>
                    <td className="text-start">{ product.title }</td>
                    <td>{ product.origin_price }</td>
                    <td>{ product.price }</td>
                    <td>
                      <span className={ product.is_enabled ? "badge bg-primary" : "badge bg-secondary"}>{ product.is_enabled ? "啟用" : "未啟用" }</span>
                    </td>
                    <td>
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn btn-outline-info btn-sm"
                          onClick={() => openModal("edit", product)}
                        >編輯</button>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => openModal("delete", product)}
                          onMouseEnter={ e => e.currentTarget.classList.add("text-light")}
                          onMouseLeave={ e => e.currentTarget.classList.remove("text-light")}
                        >刪除</button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5">尚無產品資料</td>
                </tr>
              ) }
            </tbody>
          </table>
        </div>
      </>)}

      {/* Modal */}
      <div 
        className="modal fade text-center" 
        id="productModal" 
        tabIndex="-1" 
        aria-labelledby="productModalLabel" 
        aria-hidden="true"
        ref={ productModalRef }>
        <div className="modal-dialog modal-xl">
          <div className="modal-content">
            <div 
              className={`modal-header ${ modalType === "delete" ? "bg-danger" : "bg-dark" } text-white`}>
              <h5 className="modal-title fs-5" id="productModalLabel">
                <span>
                  {/* modalType === "delete" ? "刪除產品" : (後續判斷) */}
                  { modalType === "delete" 
                  ? "刪除產品" : modalType === "edit" 
                  ? "編輯產品" 
                  : "新增產品"}
                </span>
              </h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              { modalType === "delete" ? (
                <p className="h4">確定要刪除
                <span className="text-danger"> { templateData.title } </span>嗎？
                </p>
              ) : (
                <div className="row">
                  <div className="col-sm-4">
                    <div className="mb-2">
                      <div className="mb-3">
                        <label htmlFor="imageUrl" className="form-label">主圖 | 輸入圖片網址</label>
                        <input 
                          type="text"
                          className="form-control"
                          id="imageUrl"
                          name="imageUrl"
                          placeholder="請輸入圖片連結"
                          value={ templateData.imageUrl }
                          onChange={ handleModalInputChange }
                        />
                      </div>
                      {/* 有圖片才顯示 */}
                      {
                        templateData.imageUrl && (
                          <img 
                            className="img-fluid"
                            src={ templateData.imageUrl }
                            alt="主圖" 
                          />
                        )
                      }
                    </div>
                    <hr />
                    <p className="mb-2 fs-6">副圖</p>
                    <div>
                      { templateData.imagesUrl.map( (url, index) => (
                        <div key={ index } className="mb-2">
                          <label htmlFor="imageUrl" className="form-label">輸入圖片網址</label>
                          <input 
                            type="text"
                            value={ url }
                            placeholder={`圖片網址 ${index + 1}`}
                            className="form-control mb-2"
                            onChange={ (e) => handleModalImageChange(index, e.target.value)}
                          />
                          { url && (
                            <img 
                              src={ url }
                              alt={`副圖 ${index + 1}`}
                              className="img-fluid mb-2"
                              style={{width: "100%", height: "200px", objectFit: "cover"}}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                    <div>
                      { templateData.imagesUrl.length < 5 &&
                        templateData.imagesUrl[templateData.imagesUrl.length - 1] !== "" &&
                        <button 
                        className="btn btn-outline-info btn-sm w-100 mb-2"
                        onClick={ () => handleAddImage() }>新增圖片</button>
                      }
                      {
                        templateData.imagesUrl.length >= 1 &&
                        <button
                        className="btn btn-outline-danger btn-sm w-100"
                        onClick={ () => handleRemoveImage() }>刪除圖片</button>
                      }
                    </div>
                  </div>
                  <div className="col-sm-8">
                    <div className="mb-3">
                      <label htmlFor="title" className="form-label">標題</label>
                      <input 
                        id="title"
                        name="title"
                        type="text"
                        className="form-control"
                        placeholder="請輸入標題"
                        value={ templateData.title }
                        onChange={ handleModalInputChange }
                      />
                    </div>
                    <div className="row">
                      <div className="mb-3 col-md-6">
                        <label htmlFor="category" className="form-label">分類</label>
                        <input 
                          id="category" 
                          name="category"
                          type="text"
                          className="form-control"
                          placeholder="請輸入分類"
                          value={ templateData.category }
                          onChange={ handleModalInputChange }
                        />
                      </div>
                      <div className="mb-3 col-md-6">
                        <label htmlFor="unit" className="form-label">單位</label>
                        <input 
                          id="unit"
                          name="unit"
                          type="text" 
                          className="form-control"
                          placeholder="請輸入單位"
                          value={ templateData.unit }
                          onChange={ handleModalInputChange }
                        />
                      </div>
                    </div>
                    <div className="row">
                      <div className="mb-3 col-md-6">
                        <label htmlFor="origin_price" className="form-label">原價</label>
                        <input 
                          id="origin_price"
                          name="origin_price"
                          type="number"
                          className="form-control"
                          placeholder="請輸入原價" 
                          value={ templateData.origin_price }
                          onChange={ handleModalInputChange }
                        />
                      </div>
                      <div className="mb-3 col-md-6">
                        <label htmlFor="price" className="form-label">售價</label>
                        <input 
                          id="price"
                          name="price"
                          type="number"
                          className="form-control"
                          placeholder="請輸入售價"
                          value={ templateData.price }
                          onChange={ handleModalInputChange }
                        />
                      </div>
                    </div>
                    <hr />
                    <div className="mb-3">
                      <label htmlFor="description" className="form-label">產品描述</label>
                      <textarea 
                        id="description"
                        name="description"
                        type="text" 
                        className="form-control"
                        placeholder="請輸入產品描述"
                        value={ templateData.description }
                        onChange={ handleModalInputChange }
                      ></textarea>
                    </div>
                    <hr />
                    <h5 className="h6 mb-3">商品故事</h5>
                    <div className="mb-3">
                      <label htmlFor="content.title" className="form-label">故事標題</label>
                      <input 
                        id="story_title"
                        name="story_title"
                        type="text"
                        className="form-control"
                        placeholder="請輸入商品故事的標題"
                        value={ templateData.content.story_title}
                        onChange={ handleModalInputChange } />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="content" className="form-label">故事內容</label>
                      <textarea
                        id="story_content"
                        name="story_content"
                        type="text" 
                        className="form-control"
                        placeholder="請輸入說明內容"
                        value={ templateData.content.story_content }
                        onChange={ handleModalInputChange }
                      ></textarea>
                    </div>
                    <hr />
                    <div className="mb-3">
                      <div className="form-check text-start">
                        <input 
                          id="is_enabled"
                          name="is_enabled"
                          type="checkbox" 
                          className="form-check-input"
                          checked={ templateData.is_enabled }
                          onChange={ handleModalInputChange }
                        />
                        <label htmlFor="is_enabled" className="form-check-label">是否啟用</label>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary" data-bs-dismiss="modal"
                onClick={ () => closeModal() }
              >取消
              </button>
              { modalType === "delete" ? (
                <>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={ () => deleteProduct( templateData.id) }
                  >刪除
                  </button>
                </>
              ) : (
                <>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={ () => updateProduct(templateData.id) }
                >確認</button>
                </>
              ) }
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default AppLv3