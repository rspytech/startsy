import React, { useState } from 'react';
import { Button, Form, Card, Container } from 'react-bootstrap';
import axios from 'axios';
import { useNavigate } from 'react-router';
import { useDispatch } from 'react-redux';
import { changeLoginStatus } from '../Redux/Slice';
import { ToastContainer } from 'react-toastify';
import Cookies from 'js-cookie';
import { faTruckPlane } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'react-toastify';
function Login() {
    const navigate = useNavigate()
    const [form, setForm] = useState({ identifier: '', password: '' ,isAdmin : true });
    const dispatch = useDispatch()

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        // e.preventDefault();
        console.log("function called");
        console.log(form);


        try {
            const response = await fetch(`${process.env.REACT_APP_URL}/api/authenticate`, {
                method: "POST",
                body: JSON.stringify(form),
                headers: {
                    "Content-Type": "application/json"
                }
            })
            var data = await response.json()
            console.log(data);

            if (response.status == 200) {
                dispatch(changeLoginStatus(true))
                Cookies.set('admin', data.accessToken, { expires: 1 });
                localStorage.setItem("user", JSON.stringify(response.data))
                navigate("/getUnverifiedInvetsor")
            }
            else if(response.status == 403){
                toast.error(data.message)
            }
        } catch (error) {
            console.error('Error logging in:', error.response);
        }
    };

    return (
        <div className='loginCard'>
             <ToastContainer position="top-center"/>
            <Container className="login-panel">
                <Card>
                    <Card.Body>
                        <h2 className="login-title">Login</h2>
                        <Form onSubmit={handleSubmit}>
                            <Form.Group controlId="formEmail" className="mb-3">
                                <Form.Label className='label'>Username</Form.Label>
                                <Form.Control
                                    // type="email"
                                    name="identifier"
                                    placeholder="Enter Username"
                                    onChange={handleChange}
                                />
                            </Form.Group>
                            <Form.Group controlId="formPassword" className="mb-4">
                                <Form.Label className='label'>Password</Form.Label>
                                <Form.Control
                                    type="password"
                                    name="password"
                                    placeholder="Enter password"
                                    onChange={handleChange}
                                />
                            </Form.Group>
                            <Button
                                variant="primary"
                                // type="submit"
                                className="w-100"
                                onClick={handleSubmit}
                            >
                                Login
                            </Button>
                        </Form>
                    </Card.Body>
                </Card>
            </Container>
        </div>
    );
}

export default Login;
