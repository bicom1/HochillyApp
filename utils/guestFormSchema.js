import * as Yup from "yup";
import { isValidPhoneNumber, phoneValidationMessage } from "./phoneUtils";

const validationSchema = Yup.object().shape({
  fullName: Yup.string().required("Name is required"),
  phoneNumber: Yup.string()
    .required("Phone number is required")
    .test("phone-valid", phoneValidationMessage, (value) =>
      isValidPhoneNumber(value)
    ),
});

export default validationSchema;
