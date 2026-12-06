import { Button, Modal, ModalHeader, ModalBody, ModalFooter, Form, FormGroup, Row, Col, Label, Input } from 'reactstrap';
import {useContext, useState, useRef, useEffect} from 'react';
import { SignUpSocialContext } from '../../info/dropdown/HeaderDropDownLogin';
import { useDispatch } from 'react-redux';
import { useCookies } from 'react-cookie';
import axios from "axios";
import useToast from '../../../hook/useToast.js';


export default function SignUpSocialModal() {
    const context = useContext(SignUpSocialContext);
    const { toastAlertWarning, toastAlertSuccess, toastAlertError } = useToast();
    const modalStyle = {
        width: "325px",
        // height: "500px",
        top: "20%"
        // , left: "30%"
        // , position: "fixed"
        // , transform: "translate(15%,-50%)"
    }
    const [cookie, setCookie] = useCookies(['refreshToken']);
    const dispatch = useDispatch();

    const [nickname, setNickname] = useState('');
    const [flag, setFlag] = useState({nicknameRegFlag:false, nicknameExsitsFlag:false})

    const nicknameForbidRegRef = useRef();
    const nicknameForbidExistRef = useRef();
    const nicknamePermitExistRef = useRef();

    /* 첨부 file - 기본 프로필 이미지 */
    const [profileUrl, setProfileUrl] = useState(null);
    useEffect(() => {
        // 특정 경로에 있는 파일을 읽어 Blob 객체 생성
        const filePath = '/default_profile.png';  // 파일 경로
        const xhr = new XMLHttpRequest();
        xhr.open('GET', filePath, true);
        xhr.responseType = 'blob';
        xhr.onload = () => {
          if (xhr.status === 200) {
            /* blob데이터를 Base64형태로 인코딩 */
            const reader = new FileReader();
            reader.readAsDataURL(xhr.response);
            reader.onload = e => {
                setProfileUrl(e.target.result);
            }
          }
        };
        xhr.send();
      }, []);

    /**
     * 유효성 검증 여부 3개 출력/숨김 메소드
     * @param {*} onRef - 출력 ref
     * @param {*} offRef - 숨김 ref
     */
    const validThreeCase = (onRef,offRef1,offRef2) => {
        onRef.current.style.display = 'inline-block';
        offRef1.current.style.display = 'none';
        offRef2.current.style.display = 'none';
    }

    /**
     * 닉네임 change 이벤트 유효성 검증 메소드
     * 정규표현식 통과시 중복 여부를 조회한다.
     * @param {*} e
     */
    const changeEvent = (e) => {
        let currentValue = e.target.value;
        setNickname(currentValue);
        const nicknameRegExp = new RegExp(/^[a-zA-Z가-힣][a-zA-Z가-힣0-9]{0,9}$/);// 닉네임에 대한 정규표현식
        let nicknameRegFlag = nicknameRegExp.test(currentValue) ? true : false;

        /* 백스페이스로 모두 지웠을 경우 */
        if (currentValue == '') {
            setFlag({...flag, nicknameRegFlag: false, nicknameExsitsFlag: false});
            nicknameForbidRegRef.current.style.display = 'none';
            nicknameForbidExistRef.current.style.display = 'none';
            nicknamePermitExistRef.current.style.display = 'none';
            return;
        }
        /* 정규표현식 결과 false */
        if (!nicknameRegFlag) {
            setFlag({...flag, nicknameRegFlag: false, nicknameExsitsFlag: false});
            validThreeCase(nicknameForbidRegRef, nicknameForbidExistRef, nicknamePermitExistRef);
            return;
        }
        /* 정규표현식 결과 true - 닉네임 중복여부 조회 */
        const formData = new FormData();
        formData.append('nickname', currentValue)
        axios.post('/nickname-exists', formData)
        .then(response => {
            if(response.data.exists) { // 중복된 닉네임
                setFlag({...flag, nicknameRegFlag: true, nicknameExsitsFlag: false});
                validThreeCase(nicknameForbidExistRef, nicknameForbidRegRef, nicknamePermitExistRef);
                return;
            }
            if(!response.data.exists) { // 사용가능한 닉네임
                setFlag({...flag, nicknameRegFlag: true, nicknameExsitsFlag: true});
                validThreeCase(nicknamePermitExistRef, nicknameForbidRegRef, nicknameForbidExistRef);
                return;
            }
        })
        .catch(error => {
            console.log(error)
        })
    }

    /**
     * [회원가입] 클릭 이벤트
     * 가입 성공시 바로 로그인 처리한다.
     */
    const submit = () => {
        if (nickname == '') {
            toastAlertWarning('닉네임을 입력해 주세요')
            return;
        }
        if (!flag.nicknameRegFlag) {
            toastAlertWarning('닉네임 양식에 맞지 않습니다. \n 입력란 문구를 확인해주세요.')
            return;
        }
        if (!flag.nicknameExsitsFlag) {
            toastAlertWarning('이미 사용중인 닉네임 입니다.')
            return;
        }
        const formData = new FormData();
        formData.append('nickname', nickname)
        formData.append('profileUrl', profileUrl)
        axios.post('/social-sign-up', formData)
        .then((response) => {
            if (response.data.signStatus.code == -1) {
                toastAlertError('회원가입에 실패했습니다. \n 이미 가입된 이메일인지 확인해주세요.')
                return;
            }
            if (response.data.signStatus.code == 0) {
                /* 리덕스, 쿠키 email, accessToken, refreshToken 저장 */
                dispatch({type:"NEWTOKEN", data: response.data.signInResult.createToken})
                dispatch({type:"USERID", data: response.data.signInResult.email})
                const expires = new Date();
                expires.setDate(expires.getDate() + 1); //현재날짜 + 1 = 하루
                setCookie('refreshToken', response.data.signInResult.refreshToken, {url:'/',expires})
                toastAlertSuccess("회원가입에 성공했습니다")
                context.signUpSocialToggle(); // 현재 모달 닫기
            }
        })
        .catch((error) => {
            toastAlertError('소셜 인증 정보가 없습니다. \n 다시 소셜 인증을 진행해주세요.')
        })
    }

    return(
            <Modal isOpen={context.signUpSocialShow} toggle={context.signUpSocialToggle} style={modalStyle}>
            <ModalHeader toggle={context.signUpSocialToggle} >
                    <span style={{textAlign:"center !important"}}>소셜 회원가입</span>
                </ModalHeader>
                <ModalBody>
                <Form >
                        <FormGroup>
                            <Row>
                                <Col sm={12}>
                                    <Label htmlFor='email' sm={2}>이메일</Label>
                                    <Input type='text' value={context.socialSignUpInfo.email} name='email' id='email' disabled />
                                </Col>
                            </Row>
                            <Row>
                                <Col sm={12}>
                                    <Label htmlFor='nickname' sm={2}>닉네임</Label>
                                    <span ref={nicknameForbidRegRef} style={{display:'none', color:'red'}}>&#10060; 닉네임 양식 오류</span>
                                    <span ref={nicknameForbidExistRef} style={{display:'none', color:'red'}}>&#10060; 이미 사용중 입니다</span>
                                    <span ref={nicknamePermitExistRef} style={{display:'none', color:'#0d6efd'}}>&#10004; 사용가능</span>
                                    <Input type='text' value={nickname} onChange={changeEvent} name='nickname' id='nickname' placeholder='첫글자 한or영문자 & 특수문자를 제외한 10자리' />
                                </Col>
                            </Row>
                        </FormGroup>
                    </Form>
                </ModalBody>
                <ModalFooter >
                    <Button outline color="secondary" style={{width:"285px"}}
                        onClick={(e)=>{
                            e.preventDefault();
                            submit();
                    }}>회원가입</Button>
                </ModalFooter>
            </Modal>
    )
}
